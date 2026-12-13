import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { articles, db, glossaryTerms } from "@/db";
import { MessageFlow } from "@/components/message-flow";
import { publishedSeries } from "@/components/series-list";
import { Container, SectionHeading } from "@/components/ui";
import { formatDate, isoDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [paths, news, [guide]] = await Promise.all([
    publishedSeries(),
    db.select({
      slug: articles.slug,
      title: articles.titleAr,
      date: articles.publishedAt,
    })
      .from(articles)
      .where(and(eq(articles.status, "published"), eq(articles.type, "news")))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(3)
      .catch(() => []),
    db.select({ slug: articles.slug })
      .from(articles)
      .innerJoin(glossaryTerms, eq(glossaryTerms.slug, articles.slug))
      .where(and(
        eq(articles.slug, "best-ai-agents"),
        eq(articles.type, "glossary"),
        eq(articles.status, "published"),
        eq(glossaryTerms.published, true),
      ))
      .limit(1)
      .catch(() => []),
  ]);
  const start = paths[0];

  return (
    <main>
      <Container>
        <section className="grid items-center border-b border-ink-line bg-[radial-gradient(ellipse_at_20%_55%,#102730,transparent_48%)] py-7 md:grid-cols-[1.13fr_1fr] md:gap-10 md:py-12">
          <div>
            <p className="text-sm font-semibold text-signal">دليلك العملي لوكلاء الذكاء الاصطناعي</p>
            <h1 className="my-3 text-[2rem] leading-snug font-bold lg:text-5xl">
              ابنِ وكيلك الأول <span className="text-signal">بالعربية.</span>
            </h1>
            <p className="max-w-lg text-paper-dim md:text-lg">
              ابدأ بمهمة من عملك اليومي، مثل فرز رسائل العملاء. تعلّم تنفيذها خطوة بخطوة، بالبرمجة أو من دونها.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] font-semibold md:text-base">
              <Link
                className="rounded-lg bg-signal px-5 py-2.5 text-ink hover:brightness-110"
                href={start ? `/topics/${start.slug}` : "/glossary"}
              >
                {start ? <>ابدأ مع <bdi>{start.slug === "n8n" ? "n8n" : start.title}</bdi></> : "استكشف المعجم"} ←
              </Link>
              <Link className="py-2 text-signal hover:underline" href="/contact?kind=agent">
                أحتاج من ينفّذها
              </Link>
            </div>
          </div>
          <MessageFlow />
        </section>

        {paths.length > 0 && (
          <section className="py-7 md:py-9">
            <SectionHeading title="اختر مسارك" href="/topics" linkLabel="كل السلاسل" />
            <ul className="grid gap-3 md:grid-cols-2 md:gap-5">
              {paths.map(({ slug, count, home }) => (
                <li key={slug}>
                  <Link
                    href={`/topics/${slug}`}
                    className="group flex h-full items-center gap-3 rounded-xl border border-ink-line bg-ink-raise p-4 hover:border-signal/60 lg:gap-5 lg:p-6"
                  >
                    <span
                      dir="ltr"
                      aria-hidden="true"
                      className={`grid size-11 shrink-0 place-items-center rounded-xl font-bold lg:size-14 lg:text-xl ${
                        slug === "n8n" ? "bg-[#2c2026] text-[#ff908a]" : "bg-[#1c263e] text-[#a6bafe]"
                      }`}
                    >
                      {home.icon}
                    </span>
                    <div>
                      <h3 className="text-lg leading-snug font-bold group-hover:text-signal lg:text-xl">{home.title}</h3>
                      <p className="mt-1 text-sm text-paper-dim">
                        {count.toLocaleString("ar-EG")} {count < 11 ? "دروس" : "درسًا"} · {home.summary}
                      </p>
                    </div>
                    <span className="ms-auto text-signal" aria-hidden="true">←</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {news.length > 0 && (
          <section className="border-t border-ink-line pt-6 pb-3">
            <SectionHeading title="أحدث الأخبار" href="/news" linkLabel="كل الأخبار" />
            <ul className="divide-y divide-ink-line">
              {news.map(({ slug, title, date }) => (
                <li key={slug}>
                  <Link href={`/news/${slug}`} className="flex items-baseline gap-3 py-3.5 hover:text-signal md:gap-7">
                    <time dateTime={isoDate(date)} className="w-20 shrink-0 text-xs text-paper-dim md:w-32 md:text-sm">{formatDate(date)}</time>
                    <h3 className="font-semibold md:text-lg">{title}</h3>
                    <span aria-hidden="true" className="ms-auto hidden text-signal md:block">←</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {guide && (
          <section className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-line pt-7">
            <div>
              <p className="text-sm font-semibold text-signal">دليل مختار</p>
              <h2 className="mt-1 text-xl font-bold">كيف تختار وكيل الذكاء الاصطناعي المناسب لمهمتك؟</h2>
            </div>
            <Link className="text-signal hover:underline" href={`/glossary/${guide.slug}`}>اقرأ دليل الوكلاء ←</Link>
          </section>
        )}
        <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-ink-line pt-6 text-sm text-signal">
          <Link href="/standards" className="hover:underline">معايير النشر</Link>
          <Link href="/contact?kind=correction" className="hover:underline">أبلغ عن خطأ</Link>
          <Link href="/contact?kind=agent" className="hover:underline">طلب تنفيذ مشروع ←</Link>
        </div>
      </Container>
    </main>
  );
}
