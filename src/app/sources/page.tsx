import { db } from "@/db";
import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Container, EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "المصادر الموثّقة",
  description:
    "كل رابط استُشهد به في مادة منشورة على وكلاء، وعدد المواد التي استندت إليه.",
};

/**
 * The published source ledger. One row per cited source with the number of
 * published articles that rely on it — the site's core trust claim, auditable
 * from the outside.
 */
export default async function SourcesPage() {
  type Row = {
    url: string;
    domain: string;
    title: string | null;
    citations: number;
  };

  let list: Row[] = [];
  try {
    const res = await db.execute(sql`
      SELECT s.url, s.domain, s.title,
             count(DISTINCT a.id)::int AS citations
      FROM sources s
      JOIN article_sources as_link ON as_link.source_id = s.id
      JOIN articles a ON a.id = as_link.article_id
      WHERE a.status = 'published'
      GROUP BY s.id, s.url, s.domain, s.title
      ORDER BY citations DESC, s.domain ASC, s.url ASC
      LIMIT 500
    `);
    list = (res.rows ?? []) as Row[];
  } catch {
    // DB not configured yet
  }

  return (
    <main>
      <PageHeader
        width="wide"
        title="المصادر الموثّقة"
        lede="روابط المصادر وعدد المواد المنشورة التي استندت إلى كلٍّ منها. يُحسب المقال مرة واحدة مهما تكرّر الاستشهاد."
      />

      <Container className="pb-16">
        {list.length === 0 ? (
          <EmptyState
            title="لا مصادر مسجّلة بعد"
            body="السجل يمتلئ مع أول مادة تُنشر — كل مصدر يُحفظ برابطه ونطاقه ومقتطفه."
            href="/news"
            linkLabel="الأخبار"
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-line border-y border-ink-line">
              {list.map((s) => (
                <li
                  key={s.url}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="auto" className="font-medium text-signal hover:underline break-words"
                    >
                      {s.title ?? s.domain}
                    </a>
                    <p className="font-mono text-xs text-paper-dim mt-0.5 text-right" dir="ltr">
                      {s.domain}
                    </p>
                  </div>
                  <span className="text-sm text-paper-dim shrink-0">
                    عدد المواد {s.citations}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-8 text-sm text-paper-dim leading-relaxed">
              المصدر يُحفظ برابطه ومقتطفه الأصلي، ويُربط بكل ادعاء يدعمه داخل المقال.
              التصحيح موثّق في{" "}
              <Link href="/corrections" className="text-signal hover:underline">
                سجل التصحيحات
              </Link>
              .
            </p>
          </>
        )}
      </Container>
    </main>
  );
}