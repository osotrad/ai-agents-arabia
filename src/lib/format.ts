/** Presentation helpers shared by every page — dates, type labels, badges. */

const AR_LONG = new Intl.DateTimeFormat("ar", {
  year: "numeric",
  month: "long",
  day: "numeric",
  numberingSystem: "latn",
});

const ISO_DATE = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return AR_LONG.format(date);
}

/** `YYYY-MM-DD` for the mono eyebrows — the engineering-drawing voice. */
export function isoDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return ISO_DATE.format(date);
}

export const TYPE_LABELS: Record<string, string> = {
  news: "خبر",
  summary: "ملخّص",
  explainer: "شرح",
  review: "مراجعة",
  glossary: "مصطلح",
};

export const TYPE_LABELS_PLURAL: Record<string, string> = {
  news: "الأخبار",
  summary: "الملخصات",
  explainer: "الشرح",
  review: "المراجعات",
  glossary: "المصطلحات",
};

export const ARTICLE_TYPES = ["news", "summary", "explainer", "review"] as const;

export function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type;
}

/** Badge palette per content type — keeps lists scannable. */
const TYPE_ACCENT: Record<string, string> = {
  news: "text-signal border-signal/40",
  summary: "text-sky-300 border-sky-300/40",
  explainer: "text-emerald-300 border-emerald-300/40",
  review: "text-warn border-warn/40",
  glossary: "text-fuchsia-300 border-fuchsia-300/40",
};

export function typeAccent(type: string): string {
  return TYPE_ACCENT[type] ?? "text-paper-dim border-ink-line";
}
