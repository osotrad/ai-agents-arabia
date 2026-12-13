import { db, articles } from "@/db";
import { and, asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Container,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { seriesFor } from "@/lib/series";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic } = await params;
  const s = seriesFor(topic);
  if (!s) return { title: "سلسلة غير موجودة" };
  return { title: s.title, description: s.lede };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic } = await params;

  /*
   * An unregistered slug is a label an agent put on one article, not a series.
   * Rendering a hub for it produced the empty shells this page used to show:
   * a header with no title and a list of one.
   *
   * Redirect rather than 404. When exactly one article carries the label, that
   * article is what the visitor meant, so send them there. A bare 404 would be
   * a dead end, and these URLs can already be indexed.
   */
  const t = seriesFor(topic);
  if (!t) {
    const labelled = await db
      .select({ slug: articles.slug })
      .from(articles)
      .where(and(eq(articles.topic, topic), eq(articles.status, "published")))
      .limit(2)
      .catch(() => []);
    redirect(
      labelled.length === 1 ? `/news/${labelled[0].slug}` : "/news",
    );
  }

  const list = await db
    .select({
      id: articles.id,
      slug: articles.slug,
      titleAr: articles.titleAr,
      excerptAr: articles.excerptAr,
    })
    .from(articles)
    .where(and(eq(articles.topic, topic), eq(articles.status, "published")))
    // Reading order is editorial (topicOrder), not chronological: a series
    // must not reshuffle itself when a later part is published out of order.
    .orderBy(asc(articles.topicOrder), asc(articles.publishedAt))
    .catch(() => []);

  return (
    <main>
      <PageHeader title={t.title} lede={t.lede}>
        <p className="mt-4 text-sm text-paper-dim">عدد المقالات {list.length}</p>
      </PageHeader>
      <Container width="narrow" className="pb-10">
        {list.length === 0 ? (
          <EmptyState title="لا توجد مقالات منشورة في هذه السلسلة بعد"
            body="تصفّح السلاسل الأخرى إلى حين نشر المقال الأول." href="/topics" linkLabel="كل السلاسل" />
        ) : (
          <ol className="divide-y divide-ink-line border-y border-ink-line">
            {list.map((a, i) => (
              <li key={a.id}>
                <Link href={`/news/${a.slug}`} className="group flex gap-4 py-5">
                  <span className="shrink-0 font-mono text-signal text-sm pt-1">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    {i === 0 && <p className="text-signal text-sm mb-1">ابدأ من هنا</p>}
                    <h2 className="text-lg font-semibold leading-snug group-hover:text-signal">{a.titleAr}</h2>
                    <p className="mt-2 text-sm text-paper-dim line-clamp-2">{a.excerptAr}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <Link href="/topics" className="inline-block mt-6 text-signal hover:underline">كل السلاسل ←</Link>
      </Container>
    </main>
  );
}
