import { db, articles, glossaryTerms } from "@/db";
import { and, desc, eq, asc, ne } from "drizzle-orm";
import Link from "next/link";
import { ArticleThumbnail, Container, EmptyState, SectionHeading, TypeBadge } from "@/components/ui";
import { SeriesList } from "@/components/series-list";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [[lead, ...rest], terms] = await Promise.all([
    db.select({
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
      .where(and(eq(articles.status, "published"), ne(articles.type, "glossary")))
      .orderBy(desc(articles.publishedAt))
      .limit(5)
      .catch(() => []),
    db.select({
      slug: glossaryTerms.slug,
      termAr: glossaryTerms.termAr,
      termEn: glossaryTerms.termEn,
      definitionAr: glossaryTerms.definitionAr,
    })
      .from(glossaryTerms)
      .where(eq(glossaryTerms.published, true))
      .orderBy(asc(glossaryTerms.termAr))
      .limit(6)
      .catch(() => []),
  ]);

  return (
    <main>
      <section className="border-b border-ink-line bg-ink-raise/40">
        <Container className="py-8 sm:py-12">
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
            ذكاء اصطناعي، <span className="text-signal">بعينٍ عربية.</span>
          </h1>
          <p className="mt-3 text-paper-dim sm:text-lg">
            أخبار وكلاء الذكاء الاصطناعي وشروحاتهم بالعربية، مع مصادر كل مادة.
          </p>
        </Container>
      </section>
      <Container className="space-y-12 py-8 sm:py-10">
        {lead ? (
          <section>
            <SectionHeading title="أحدث المواد" href="/news" linkLabel="كل الأخبار" />
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Link href={`/news/${lead.slug}`} className="group">
                <div className="flex items-center gap-3 text-xs text-paper-dim">
                  <TypeBadge type={lead.type} />
                  {formatDate(lead.publishedAt)}
                </div>
                <h3 className="mt-3 text-2xl sm:text-3xl leading-snug font-bold group-hover:text-signal">
                  {lead.titleAr}
                </h3>
                {lead.excerptAr && (
                  <p className="mt-3 text-paper-dim leading-relaxed line-clamp-3">{lead.excerptAr}</p>
                )}
                {lead.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lead.imageUrl} alt={lead.imageAlt ?? ""} fetchPriority="high"
                    className="mt-5 w-full aspect-video object-contain bg-ink-raise" />
                )}
              </Link>
              <ul className="divide-y divide-ink-line">
                {rest.map((a) => (
                  <li key={a.id} className="py-4 first:pt-0">
                    <Link href={`/news/${a.slug}`} className="group flex gap-3 items-start">
                      <ArticleThumbnail article={a} />
                      <div className="min-w-0">
                        <p className="text-xs text-paper-dim">{formatDate(a.publishedAt)}</p>
                        <h3 className="mt-1 font-semibold leading-snug group-hover:text-signal">{a.titleAr}</h3>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : (
          <EmptyState
            title="لا تتوفر مواد حديثة حاليًا"
            body="يمكنك العودة لاحقًا أو الاطلاع على معايير النشر."
            href="/standards"
            linkLabel="معايير النشر"
          />
        )}
        <SeriesList home />
        {terms.length > 0 && (
          <section>
            <SectionHeading title="من المعجم" href="/glossary" linkLabel="المعجم كاملًا" />
            <dl className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {terms.map((t) => (
                <div key={t.slug} className="border border-ink-line p-4">
                  <dt className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <Link href={`/glossary/${t.slug}`} className="font-bold hover:text-signal">
                      {t.termAr}
                    </Link>
                    <span className="font-mono text-xs text-paper-dim" dir="ltr">{t.termEn}</span>
                  </dt>
                  <dd className="mt-2 text-sm text-paper-dim leading-relaxed line-clamp-2">{t.definitionAr}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <section className="flex flex-wrap justify-between gap-4 border-t border-ink-line pt-6 text-sm">
          <Link href="/standards" className="text-signal hover:underline">كيف نتحقق من المصادر؟</Link>
          <Link href="/contact?kind=correction" className="text-signal hover:underline">أبلغ عن خطأ ←</Link>
        </section>
      </Container>
    </main>
  );
}
