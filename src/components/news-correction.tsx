"use client";

import { useState } from "react";
import type { Evidence } from "@/lib/editorial";

const field = "mt-1 block w-full rounded border border-ink-line bg-ink p-3 text-paper focus:border-signal";
const secondary = "rounded border border-ink-line px-3 py-2 hover:border-signal";

export function NewsCorrectionForm({ article, evidence }: {
  article: { id: string; version: number; titleAr: string; excerptAr: string | null; bodyMd: string };
  evidence: Evidence[];
}) {
  const [open, setOpen] = useState(false);
  const initialRows = () => Array.from({ length: Math.max(2, evidence.length) }, (_, i) => i);
  const [rows, setRows] = useState(initialRows);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return (
    <button type="button" className={secondary + " mt-4 text-sm text-signal"} onClick={() => setOpen(true)}>
      تصحيح الخبر المنشور
    </button>
  );

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !confirmed) return;
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    const bodyMd = value("bodyMd");
    // Textareas normalize line endings. Don't re-render untouched legacy HTML.
    const bodyChanged = bodyMd !== article.bodyMd.replace(/\r\n?/g, "\n");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/news-correction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId: article.id, version: article.version, sourcesIndependent: confirmed,
          titleAr: value("titleAr") === article.titleAr ? undefined : value("titleAr"),
          excerptAr: value("excerptAr") === (article.excerptAr ?? "") ? undefined : value("excerptAr"),
          bodyMd: bodyChanged ? bodyMd : undefined,
          whatChanged: value("whatChanged"),
          evidence: rows.map(i => ({
            url: value("url" + i), claim: value("claim" + i), excerpt: value("excerpt" + i),
          })),
        }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const result = await res.json();
      if (res.status === 401) setError("انتهت الجلسة. احتفظ بتعديلاتك وسجّل الدخول مجددًا.");
      else if (result.issues) setError("راجع أطوال الحقول وروابط المصادر والمقتطفات.");
      else setError(res.status >= 500 ? "تعذّر حفظ التصحيح. تحقّق من النسخة الحالية." : result.error);
    } catch {
      setError("تعذّر تأكيد الحفظ. تحقّق من النسخة المنشورة قبل إعادة المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-5 border-t border-ink-line pt-5 text-sm">
      <fieldset disabled={busy} className="min-w-0 space-y-4" onChange={() => { setConfirmed(false); setError(""); }}>
        <legend className="mb-3 text-lg font-bold">تصحيح الخبر المنشور</legend>
        <label className="block">العنوان
          <input name="titleAr" className={field} defaultValue={article.titleAr} required minLength={5} maxLength={300} />
        </label>
        <label className="block">الملخّص
          <textarea name="excerptAr" className={field} defaultValue={article.excerptAr ?? ""} maxLength={600} />
        </label>
        <label className="block">النص بصيغة Markdown
          <textarea name="bodyMd" rows={9} className={field} defaultValue={article.bodyMd} required minLength={80} maxLength={60000} />
        </label>
        <h3 className="font-bold">الأدلة بعد التصحيح</h3>
        <p className="text-paper-dim">ستحلّ هذه القائمة محلّ الإسناد الحالي. احتفظ بكل دليل ما زال يدعم الخبر.</p>
        {rows.map((i, index) => (
          <fieldset key={i} className="min-w-0 space-y-3 rounded border border-ink-line p-3">
            <legend className="px-2 text-signal">الدليل {index + 1}</legend>
            <label className="block">رابط المصدر
              <input name={"url" + i} dir="ltr" type="url" className={field} defaultValue={evidence[i]?.url} required />
            </label>
            <label className="block">الادعاء
              <textarea name={"claim" + i} className={field} defaultValue={evidence[i]?.claim} minLength={3} maxLength={600} required />
            </label>
            <label className="block">المقتطف الأصلي
              <textarea name={"excerpt" + i} dir="auto" rows={3} className={field} defaultValue={evidence[i]?.excerpt ?? ""} maxLength={8000} required />
            </label>
            {rows.length > 2 && <button type="button" className="text-warn" onClick={() => {
              setRows(rows.filter(n => n !== i)); setConfirmed(false);
            }}>إزالة الدليل {index + 1}</button>}
          </fieldset>
        ))}
        {rows.length < 80 && <button type="button" className={secondary} onClick={() => {
          setRows([...rows, Math.max(evidence.length - 1, ...rows) + 1]); setConfirmed(false);
        }}>إضافة دليل</button>}
        <label className="block">ما الذي تغيّر؟ سيظهر هذا النص للقرّاء في الخبر وسجل التصحيحات.
          <textarea name="whatChanged" className={field} minLength={5} maxLength={2000} required />
        </label>
      </fieldset>
      <label className="my-4 flex items-start gap-2">
        <input type="checkbox" className="mt-1" disabled={busy} checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
        راجعت التعديلات وتحققت من استقلال مصدرين على الأقل وأوافق على النشر الفوري.
      </label>
      {error && <p role="alert" className="mb-3 text-warn">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !confirmed} className="rounded bg-signal px-4 py-2 font-bold text-ink disabled:opacity-50">
          {busy ? "جارٍ الحفظ…" : "نشر التصحيح"}
        </button>
        <button type="button" disabled={busy} className={secondary} onClick={() => {
          setOpen(false); setConfirmed(false); setError("");
          setRows(initialRows());
        }}>إلغاء التعديلات</button>
      </div>
    </form>
  );
}
