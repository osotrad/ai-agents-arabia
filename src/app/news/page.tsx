import { db, articles } from "@/db";
import { and, desc, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { archiveCounts, archiveHref, archiveType, pageLinks, pageNumber, PAGE_SIZE } from "@/lib/discovery";
import type { Metadata } from "next";
import {
  ArticleRow,
  Container,
  EmptyState,
  PageHeader,
  type ArticleSummary,
} from "@/components/ui";
import { ARTICLE_TYPES, TYPE_LABELS_PLURAL } from "@/lib/format";

export const dynamic = "force-dynamic";

type SP = { type?: string; page?: string };

/**
 * /news is the canonical listing. Every `?type=` variant is a filtered subset of
 * the same list: thin, near-duplicate, and already reachable from /news, so it
 * is kept out of the index with `noindex, follow` (links still pass signals).
 *
 * The filtered view deliberately sets NO canonical: noindex + a canonical that
 * points at a different URL is a mixed signal. `alternates` is replaced, not
 * merged, so the RSS link from the root layout is repeated here.
 *
 * This page stays crawlable (not in robots.txt) so the noindex is actually seen.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const params = await searchParams;
  const page = pageNumber(params.page);
  const type = archiveType(params.type);
  return {
    title: page === 1 ? "الأخبار" : `الأخبار | الصفحة ${page}`,
    description: "أرشيف الأخبار والشروح عن وكلاء الذكاء الاصطناعي.",
    ...(type ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: type ? null : archiveHref(page),
      types: { "application/rss+xml": [{ url: "/feed.xml", title: "وكلاء" }] },
    },
  };
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const params = await searchParams;
  const active = archiveType(params.type);
  const page = pageNumber(params.page);
  const counts = await archiveCounts().catch(() => null);
  const total = active ? counts?.get(active) ?? 0
    : [...(counts?.values() ?? [])].reduce((sum, n) => sum + n, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (counts && page > pages) redirect(archiveHref(pages, active));
  if (params.page !== undefined && String(page) !== params.page) redirect(archiveHref(page, active));

  let list: ArticleSummary[] = [];
  let unavailable = !counts;
  try {
    list = await db.select({
        id: articles.id,
        slug: articles.slug,
        titleAr: articles.titleAr,
        excerptAr: articles.excerptAr,
        type: articles.type,
        publishedAt: articles.publishedAt,
        imageUrl: articles.imageUrl,
        imageAlt: articles.imageAlt,
      })
      .from(articles)
      .where(and(
        eq(articles.status, "published"),
        active ? eq(articles.type, active) : ne(articles.type, "glossary"),
      ))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE);
  } catch {
    unavailable = true;
  }

  return (
    <main>
      <PageHeader
        width="wide"
        title="الأخبار"
        lede="أخبار وشروح عن وكلاء الذكاء الاصطناعي، من الأحدث إلى الأقدم."
      />

      {/* Type filter — plain links, so it works without JavaScript. */}
      <div className="border-y border-ink-line bg-ink-raise/30">
        <Container className="py-3 flex flex-wrap items-center gap-2">
          <Link
            href="/news"
            aria-current={!active ? "page" : undefined}
            className={`px-2 py-2 text-sm border transition-colors ${
              !active
                ? "border-signal text-signal"
                : "border-ink-line text-paper-dim hover:text-paper"
            }`}
          >
            الكل
          </Link>
          {ARTICLE_TYPES.filter(t => counts?.has(t)).map((t) => (
            <Link
              key={t}
              href={archiveHref(1, t)}
              aria-current={active === t ? "page" : undefined}
              className={`px-2 py-2 text-sm border transition-colors ${
                active === t
                  ? "border-signal text-signal"
                  : "border-ink-line text-paper-dim hover:text-paper"
              }`}
            >
              {TYPE_LABELS_PLURAL[t]}
            </Link>
          ))}
          <span className="hidden sm:block ms-auto text-sm text-paper-dim">
            {!unavailable && <>إجمالي المواد {total}</>}
          </span>
        </Container>
      </div>

      <Container className="py-4">
        {unavailable ? (
          <EmptyState title="تعذّر تحميل الأرشيف" body="حاول مرة أخرى بعد قليل." href="/news" linkLabel="إعادة المحاولة" />
        ) : list.length === 0 ? (
          <EmptyState
            title="قسم فارغ حاليًا"
            body="لا توجد مواد في هذا القسم بعد — تابع خلاصة RSS أو تصفّح قسماً آخر."
            href="/feed.xml"
            linkLabel="/feed.xml"
          />
        ) : (
          <ul className="divide-y divide-ink-line border-y border-ink-line">
            {list.map((a) => (
              <ArticleRow key={a.id} article={a} />
            ))}
          </ul>
        )}

        {!unavailable && pages > 1 && (
          <nav aria-label="صفحات الأرشيف" className="mt-7 flex flex-wrap items-center justify-center gap-2 text-sm">
            {page > 1 && <Link rel="prev" className="p-3 text-signal" href={archiveHref(page - 1, active)}>→ السابق</Link>}
            <div className="order-first flex w-full flex-wrap justify-center gap-2 sm:order-none sm:w-auto">
              {pageLinks(page, pages).map((n, i, all) => (
                <span className="inline-flex items-center gap-2" key={n}>
                  {n - all[i - 1] > 1 && <span aria-hidden="true">…</span>}
                  <Link
                    href={archiveHref(n, active)}
                    aria-label={`صفحة ${n}`}
                    aria-current={page === n ? "page" : undefined}
                    className={`grid size-11 place-items-center rounded-lg border ${page === n
                      ? "border-signal bg-signal text-ink" : "border-ink-line hover:border-signal"}`}
                  >{n}</Link>
                </span>
              ))}
            </div>
            {page < pages && <Link rel="next" className="p-3 text-signal" href={archiveHref(page + 1, active)}>التالي ←</Link>}
          </nav>
        )}

        <div className="mt-10 flex flex-wrap gap-4 text-xs text-paper-dim">
          <span>
            تبحث عن مصطلح بعينه؟{" "}
            <Link href="/glossary" className="text-signal hover:underline">
              المعجم العربي
            </Link>
          </span>
          <span>
            أو ابحث في النصوص عبر{" "}
            <Link href="/search" className="text-signal hover:underline">
              صفحة البحث
            </Link>
          </span>
        </div>
      </Container>
    </main>
  );
}
