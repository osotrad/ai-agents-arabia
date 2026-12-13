import { db, articles } from "@/db";
import { and, count, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { EmptyState, SectionHeading } from "@/components/ui";
import { SERIES } from "@/lib/series";

export async function SeriesList({ home = false }: { home?: boolean }) {
  const rows = await db
    .select({ topic: articles.topic, n: count() })
    .from(articles)
    .where(and(eq(articles.status, "published"), inArray(articles.topic, SERIES.map(s => s.slug))))
    .groupBy(articles.topic)
    .catch(() => []);
  const counts = new Map(rows.map(({ topic, n }) => [topic, n]));
  const live = SERIES.filter(s => (counts.get(s.slug) ?? 0) >= s.minArticles);

  if (!live.length) {
    return home ? null : (
      <EmptyState
        title="لا توجد سلاسل منشورة بعد"
        body="ستظهر هنا أول سلسلة عند نشر مقالين منها."
        href="/news"
        linkLabel="كل الأخبار"
      />
    );
  }

  return (
    <section>
      {home && <SectionHeading title="سلاسل تعليمية" href="/topics" linkLabel="كل السلاسل" />}
      <ul className="grid gap-4 sm:grid-cols-2">
        {live.map((s) => (
          <li key={s.slug}>
            <Link href={`/topics/${s.slug}`}
              className="group block h-full border border-ink-line bg-ink-raise/60 p-5 hover:border-signal/50">
              <h2 className="text-lg font-bold leading-snug group-hover:text-signal">
                {s.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-paper-dim">{s.lede}</p>
              <p className="mt-4 text-sm text-signal">عدد المقالات {counts.get(s.slug)} ←</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
