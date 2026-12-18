import { eq, sql } from "drizzle-orm";
import { articles, db } from "@/db";
import { ContentError, renderEdit } from "./content";
import { assessNews, loadEvidence, normalizeUrl, type Evidence } from "./editorial";
import { sha256Hex } from "./hash";
import { revalidateArticle } from "./revalidate";
import type { NewsCorrection } from "./schemas";

const conflict = () => new ContentError("تغيّرت النسخة المنشورة. أعد فتح الخبر وراجع التعديل.", 409);

function fingerprint(rows: Evidence[]) {
  return JSON.stringify(rows.map(r => JSON.stringify([r.url, r.claim, r.excerpt])).sort());
}

// The only caller is the human-only admin route. Never unpublish an article to edit it.
export async function correctPublishedNews(input: NewsCorrection) {
  const [a] = await db.select().from(articles).where(eq(articles.id, input.articleId)).limit(1);
  if (!a) throw new ContentError("الخبر غير موجود.", 404);
  if (a.type !== "news" || a.status !== "published" || a.version !== input.version) throw conflict();

  const title = input.titleAr ?? a.titleAr;
  const summary = input.excerptAr ?? a.excerptAr;
  const md = input.bodyMd ?? a.bodyMd;
  const evidence = input.evidence.map(row => ({ ...row, url: normalizeUrl(row.url) }));
  const keys = new Set(evidence.map(r => JSON.stringify([r.url, r.claim])));
  if (keys.size !== evidence.length) throw new ContentError("تكرّر الادعاء نفسه مع المصدر نفسه.", 422);
  const { errors } = assessNews([title, summary, md].join("\n"), evidence);
  if (errors.length) throw new ContentError(errors.join(" "), 422);

  if (title === a.titleAr && summary === a.excerptAr && md === a.bodyMd &&
      fingerprint(evidence) === fingerprint(await loadEvidence([a.id]))) {
    throw new ContentError("لم يتغيّر النص أو الإسناد.", 422);
  }
  const html = md === a.bodyMd ? a.bodyHtml : await renderEdit(a.bodyHtml, md);
  const rows = await Promise.all(evidence.map(async r => ({
    ...r, domain: new URL(r.url).hostname, hash: await sha256Hex(r.url),
  })));

  // Neon HTTP: one PostgreSQL statement. Every write depends on the version
  // guard. Sibling CTEs see the pre-update snapshot unless reading RETURNING.
  const result = await db.execute(sql`
    with changed as (
      update articles set title_ar = ${title}, excerpt_ar = ${summary},
        body_md = ${md}, body_html = ${html}, version = version + 1, updated_at = now()
      where id = ${a.id} and version = ${a.version} and status = 'published' and type = 'news'
      returning id, version
    ), incoming as (
      select c.id as article_id, i.* from changed c cross join
        jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
        as i(url text, domain text, hash text, claim text, excerpt text)
    ), resolved as (
      insert into sources (url, domain, content_hash)
      select distinct url, domain, hash from incoming order by url
      on conflict (url) do update set url = excluded.url
      returning id, url
    ), links as (
      select i.article_id, r.id as source_id, i.claim, i.excerpt
      from incoming i join resolved r using (url)
    ), removed as (
      delete from article_sources old using changed c
      where old.article_id = c.id and not exists (
        select 1 from links l where l.source_id = old.source_id and l.claim = old.claim
      )
    ), added as (
      insert into article_sources (article_id, source_id, claim, excerpt)
      select article_id, source_id, claim, excerpt from links
      on conflict (article_id, source_id, claim) do update set excerpt = excluded.excerpt
    ), previous as (
      insert into revisions (article_id, version, body_md, changed_by, reason)
      select a.id, a.version, a.body_md, 'human', ${input.whatChanged}
      from articles a join changed c on a.id = c.id
      returning id, article_id
    ), notice as (
      insert into corrections (article_id, what_changed)
      select id, ${input.whatChanged} from changed returning id, article_id
    ), logged as (
      insert into audit_log (actor, action, target_type, target_id, metadata)
      select 'human', 'article.correct', 'article', a.id, jsonb_build_object(
        'revisionId', p.id, 'correctionId', n.id, 'version', a.version,
        'titleAr', a.title_ar, 'excerptAr', a.excerpt_ar, 'bodyHtml', a.body_html,
        'sourcesIndependent', true, 'evidence', coalesce((
          select jsonb_agg(jsonb_build_object('sourceId', s.id, 'url', s.url,
            'claim', l.claim, 'excerpt', coalesce(l.excerpt, s.raw_excerpt)))
          from article_sources l join sources s on s.id = l.source_id
          where l.article_id = a.id
        ), '[]'::jsonb))
      from articles a join previous p on p.article_id = a.id join notice n on n.article_id = a.id
    )
    select version from changed
  `);
  if (!result.rows.length) throw conflict();
  revalidateArticle(a.slug);
  return { slug: a.slug, version: a.version + 1 };
}
