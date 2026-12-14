import { archiveCounts, archiveType, searchPublished } from "@/lib/discovery";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArticleThumbnail,
  Container,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { ARTICLE_TYPES, TYPE_LABELS_PLURAL } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "البحث",
  description: "ابحث في العناوين والمقتطفات ونصوص المواد المنشورة.",
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; type?: string }>;
}) {
  const { q, type } = await searchParams;
  const query = ((Array.isArray(q) ? q[0] : q) ?? "").trim();
  const active = archiveType(type);
  const counts = !query ? await archiveCounts().catch(() => null) : null;
  const results = await searchPublished({ q: query, type: active, limit: 40 }).catch(() => null);

  return (
    <main>
      <PageHeader
        title="البحث في الموقع"
        lede="ابحث في العناوين والمقتطفات ونصوص المواد المنشورة."
      />

      <Container width="narrow" className="pb-16">
        <form action="/search" className="flex flex-wrap gap-3">
          {active && <input type="hidden" name="type" value={active} />}
          <label htmlFor="q" className="sr-only">
            كلمة البحث
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="اكتب كلمة أو اسم منتج…"
            className="flex-1 min-w-0 border border-ink-line bg-ink-raise px-4 py-3 text-sm placeholder:text-paper-dim focus:border-signal focus:outline-none transition-colors"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-signal text-ink text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            ابحث
          </button>
        </form>

        {active && (
          <p className="mt-4 text-sm text-paper-dim">
            ضمن {TYPE_LABELS_PLURAL[active]} · <Link href={`/search?q=${encodeURIComponent(query)}`} className="text-signal">إلغاء التصفية</Link>
          </p>
        )}

        {!query ? (
          <div className="mt-10">
            <p className="font-mono text-xs text-signal mb-4">اقتراحات</p>
            <div className="flex flex-wrap gap-2">
              {ARTICLE_TYPES.filter(t => counts?.has(t)).map((t) => (
                <Link
                  key={t}
                  href={`/news?type=${t}`}
                  className="px-3 py-1.5 border border-ink-line text-xs text-paper-dim hover:border-signal hover:text-signal transition-colors"
                >
                  {TYPE_LABELS_PLURAL[t]}
                </Link>
              ))}
            </div>
          </div>
        ) : !results ? (
          <p role="alert" className="mt-8 text-warn">تعذّر تحميل نتائج البحث. حاول مرة أخرى بعد قليل.</p>
        ) : results.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title={`لا نتائج لـ «${query}»`}
              body="جرّب كلمة أقصر، أو تصفّح الأخبار مباشرة."
              href="/news"
              linkLabel="كل الأخبار"
            />
          </div>
        ) : (
          <div className="mt-10">
            <p className="text-sm text-paper-dim mb-4">
              نتائج البحث عن «<bdi>{query}</bdi>» ({results.length === 40 ? "أول 40 نتيجة" : results.length})
            </p>
            <ul className="divide-y divide-ink-line border-y border-ink-line">
              {results.map((r) => (
                <li key={r.id} className="py-5">
                  <Link href={r.path} className="group flex gap-5">
                    <ArticleThumbnail article={r} />
                    <div className="min-w-0">
                      <span className="font-semibold group-hover:text-signal transition-colors">
                        {r.titleAr}
                      </span>
                      {r.excerptAr && (
                        <p className="mt-1.5 text-sm text-paper-dim line-clamp-2">
                          {r.excerptAr}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </main>
  );
}