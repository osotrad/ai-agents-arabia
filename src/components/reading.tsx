import Link from "next/link";
import type { Position } from "@/lib/lessons";
import type { readingIndex } from "@/lib/reading";

export function LessonHeader({ lesson }: { lesson: Position }) {
  const { series, total, index } = lesson;
  return (
    <nav aria-label="موضع الدرس" className="mb-6 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/topics/${series.slug}`} className="font-semibold text-signal hover:underline">
          <bdi>{series.title}</bdi>
        </Link>
        <span className="text-paper-dim">الدرس {index + 1} من {total}</span>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i === index ? "bg-signal" : i < index ? "bg-signal/40" : "bg-ink-line"}`} />
        ))}
      </div>
    </nav>
  );
}

export function LessonFooter({ lesson }: { lesson: Position }) {
  const { previous, next, series } = lesson;
  return (
    <nav aria-label="التنقل بين الدروس" className="mt-10 border-y border-ink-line py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold">{next ? "تابع التعلّم" : "وصلت إلى نهاية المسار"}</h2>
        <Link className="text-sm text-signal hover:underline" href={`/topics/${series.slug}`}>كل دروس المسار</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {previous && (
          <Link rel="prev" href={previous.path} className="rounded-xl border border-ink-line p-4 hover:border-signal/60">
            <span className="mb-2 block text-sm text-paper-dim">→ الدرس السابق</span>
            <bdi className="font-semibold">{previous.titleAr}</bdi>
          </Link>
        )}
        <Link
          href={next?.path ?? "/topics"}
          rel={next ? "next" : undefined}
          className={`rounded-xl border border-signal/35 bg-signal-dim p-4 hover:border-signal ${previous ? "" : "sm:col-span-2"}`}
        >
          <span className="mb-2 block text-sm text-signal">{next ? "الدرس التالي" : "الخطوة التالية"} ←</span>
          <bdi className="font-semibold">{next?.titleAr ?? "استكشف مسارًا آخر"}</bdi>
        </Link>
      </div>
    </nav>
  );
}

export function Contents({ sections }: Pick<ReturnType<typeof readingIndex>, "sections">) {
  if (!sections.length) return null;
  return (
    <details id="reading-index" className="my-6 scroll-mt-28 rounded-xl border border-ink-line bg-ink-raise">
      <summary className="cursor-pointer px-5 py-3.5 font-semibold text-signal">
        فهرس المحتوى <span className="ms-2 text-sm font-normal text-paper-dim">({sections.length})</span>
      </summary>
      <nav aria-label="فهرس المحتوى" className="px-5 pb-3">
        <ol className="divide-y divide-ink-line">
          {sections.map(({ id, label }, index) => (
            <li key={id}>
              <a href={`#${id}`} className="flex items-baseline gap-3 py-2.5 hover:text-signal">
                <span className="font-mono text-xs text-signal" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 wrap-anywhere">{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
