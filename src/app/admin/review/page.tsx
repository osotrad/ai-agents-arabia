import { pageNumber } from "@/lib/discovery";
import { assessNews, loadEvidence } from "@/lib/editorial";
import { cookies } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { Container, Eyebrow } from "@/components/ui";
import { NewsCorrectionForm } from "@/components/news-correction";
import { ReviewActions } from "@/components/review-actions";
import { db, articles } from "@/db";
import { and, asc, desc, eq, isNull, lt, count } from "drizzle-orm";
import { ADMIN_SESSION_COOKIE, isAdminKey } from "@/lib/auth";
import { isoDate, typeLabel } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "مراجعة المقالات",
  robots: { index: false, follow: false },
};

const TABS = [
  { status: "pending_review", label: "بانتظار المراجعة" },
  { status: "draft", label: "مسودّات" },
  { status: "needs_recheck", label: "بحاجة تحديث" },
  { status: "published", label: "منشورة" },
  { status: "overdue", label: "تأخرت المراجعة" },
  { status: "unscheduled", label: "بلا موعد" },
  { status: "archived", label: "مرفوضة" },
] as const;

export default async function AdminReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string; page?: string }>;
}) {
  const jar = await cookies();
  // The admin key lives in an HttpOnly cookie set by /api/admin/session — it is
  // never read from, or written to, the URL.
  const authorized = isAdminKey(jar.get(ADMIN_SESSION_COOKIE)?.value);
  const { error } = await searchParams;

  if (!authorized) {
    return (
      <main>
        <Container width="reading" className="py-24">
          <Eyebrow>admin</Eyebrow>
          <h1 className="mt-3 text-2xl font-bold mb-3">قائمة المراجعة</h1>
          <p className="text-paper-dim leading-relaxed mb-8">
            هذه الصفحة تتطلب مفتاح المدير. أدخله هنا فيُحفظ في جلسة قصيرة
            (HttpOnly) — لا يظهر في الرابط ولا في سجل المتصفح.
          </p>

          {error && (
            <p className="mb-6 border-r-2 border-warn pr-3 text-sm text-warn">
              المفتاح غير صحيح، أو انتهت الجلسة. حاول مجددًا.
            </p>
          )}

          <form
            action="/api/admin/session"
            method="post"
            className="flex flex-wrap gap-3 max-w-md"
          >
            <label htmlFor="admin-key" className="sr-only">
              مفتاح المدير
            </label>
            <input
              id="admin-key"
              name="key"
              type="password"
              autoComplete="current-password"
              placeholder="ADMIN_API_KEY"
              dir="ltr"
              className="flex-1 min-w-48 border border-ink-line bg-ink-raise px-4 py-2.5 font-mono text-sm placeholder:text-paper-dim focus:border-signal focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-signal text-ink text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              دخول
            </button>
          </form>

          <p className="mt-6 text-xs text-paper-dim">
            <Link href="/" className="text-signal hover:underline">
              العودة إلى الموقع
            </Link>
          </p>
        </Container>
      </main>
    );
  }

  const params = await searchParams;
  const active = TABS.find(t => t.status === params.status)?.status ?? "pending_review";
  const due = active === "overdue";
  const filter = due || active === "unscheduled"
    ? and(eq(articles.status, "published"), due ? lt(articles.recheckAfter, new Date()) : isNull(articles.recheckAfter))
    : eq(articles.status, active);
  const pageSize = 12;
  let page = 1;
  let total = 0;
  let queue: (typeof articles.$inferSelect)[] = [];
  let evidence: Awaited<ReturnType<typeof loadEvidence>> = [];
  let unavailable = false;
  try {
    const [size] = await db.select({ n: count() }).from(articles).where(filter);
    total = size.n;
    page = Math.min(pageNumber(params.page), Math.max(1, Math.ceil(total / pageSize)));
    queue = await db.select().from(articles).where(filter)
      .orderBy(due ? asc(articles.recheckAfter) : desc(articles.createdAt), desc(articles.id))
      .limit(pageSize).offset((page - 1) * pageSize);
    evidence = await loadEvidence(queue.map(a => a.id));
  } catch {
    unavailable = true;
  }

  return (
    <main>
      <Container className="py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-line pb-6">
          <div>
            <Eyebrow>admin</Eyebrow>
            <h1 className="mt-2 text-2xl font-bold">
              قائمة المراجعة{" "}
              <span className="font-mono text-sm text-paper-dim" dir="ltr">
                ({total})
              </span>
            </h1>
          </div>
          <form action="/api/admin/session" method="post">
            <input type="hidden" name="action" value="logout" />
            <button
              type="submit"
              className="border border-ink-line px-4 py-2 text-xs text-paper-dim hover:border-warn hover:text-warn transition-colors"
            >
              إنهاء الجلسة
            </button>
          </form>
        </div>

        <nav className="flex flex-wrap gap-2 py-5">
          {TABS.map((t) => (
            <Link
              key={t.status}
              href={`/admin/review?status=${t.status}`}
              className={`px-3 py-1.5 font-mono text-xs border transition-colors ${
                active === t.status
                  ? "border-signal text-signal"
                  : "border-ink-line text-paper-dim hover:text-paper"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        {unavailable ? (
          <p role="alert" className="text-warn">تعذّر تحميل بيانات المراجعة. أعد المحاولة قبل اتخاذ قرار.</p>
        ) : queue.length === 0 ? (
          <p className="border border-dashed border-ink-line p-10 text-center text-paper-dim">
            لا مواد في هذا القسم.
          </p>
        ) : (
          <ul className="space-y-5">
            {queue.map((a) => {
              const links = evidence.filter(link => link.articleId === a.id);
              const issues = a.type === "news"
                ? assessNews([a.titleAr, a.excerptAr, a.bodyMd].join("\n"), links).errors
                : [];
              return (
              <li
                key={a.id}
                className="border border-ink-line bg-ink-raise/40 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-xs text-signal">
                      {typeLabel(a.type)} · {a.slug}
                    </p>
                    <h2 className="mt-1.5 text-lg font-bold">{a.titleAr}</h2>
                  </div>
                  <div className="font-mono text-[11px] text-paper-dim text-start shrink-0 space-y-0.5">
                    <p dir="ltr">
                      conf: {a.confidenceScore?.toFixed(2) ?? "—"}
                    </p>
                    <p dir="ltr">{isoDate(a.createdAt)}</p>
                    <p dir="ltr">v{a.version}</p>
                  </div>
                </div>

                {a.excerptAr && (
                  <p className="text-paper-dim text-sm mb-4 leading-relaxed">
                    {a.excerptAr}
                  </p>
                )}

                <details className="text-sm group">
                  <summary className="cursor-pointer text-signal select-none">
                    عرض النص الكامل
                  </summary>
                  <pre className="whitespace-pre-wrap wrap-anywhere font-sans text-paper-dim mt-4 leading-loose border-t border-ink-line pt-4">
                    {a.bodyMd}
                  </pre>
                </details>

                {a.status === "published" && (
                  <p className="mt-4 text-sm">موعد المراجعة {a.recheckAfter ? isoDate(a.recheckAfter) : "غير محدد"}</p>
                )}
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer text-signal">الادعاءات ومقتطفات المصادر ({links.length})</summary>
                  <ul className="divide-y divide-ink-line">
                    {links.map(({ url, claim, excerpt }, i) => (
                      <li className="py-4 wrap-anywhere" key={i}>
                        <p className="font-semibold">{claim}</p>
                        {/^https?:\/\//i.test(url) && (
                          <a className="block text-signal underline" dir="ltr" href={url} target="_blank" rel="noopener noreferrer">{url}</a>
                        )}
                        <blockquote dir="auto" className="mt-2 whitespace-pre-wrap text-paper-dim">{excerpt || "لا يوجد مقتطف"}</blockquote>
                      </li>
                    ))}
                  </ul>
                </details>
                {issues.length > 0 && (
                  <ul className="mt-4 text-sm text-warn">{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>
                )}
                {a.status === "published" && a.type === "news" && (
                  <NewsCorrectionForm
                    key={a.version}
                    article={{ id: a.id, version: a.version, titleAr: a.titleAr, excerptAr: a.excerptAr, bodyMd: a.bodyMd }}
                    evidence={links}
                  />
                )}
                {(active === "pending_review" || active === "draft") && (
                  <ReviewActions articleId={a.id} version={a.version} news={a.type === "news"} blocked={issues.length > 0} />
                )}
              </li>
              );
            })}
          </ul>
        )}
        {!unavailable && total > pageSize && (
          <nav className="mt-6 flex gap-5 text-signal" aria-label="صفحات المراجعة">
            {page > 1 && <Link href={`/admin/review?status=${active}&page=${page - 1}`}>السابق</Link>}
            <span className="text-paper-dim">صفحة {page} من {Math.ceil(total / pageSize)}</span>
            {page * pageSize < total && <Link href={`/admin/review?status=${active}&page=${page + 1}`}>التالي</Link>}
          </nav>
        )}
      </Container>
    </main>
  );
}