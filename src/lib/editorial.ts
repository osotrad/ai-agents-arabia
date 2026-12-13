import { inArray, eq, sql } from "drizzle-orm";
import { db, articleSources, sources } from "@/db";

export interface Evidence {
  url: string;
  claim: string;
  excerpt: string | null;
}

export function normalizeUrl(u: string): string {
  try {
    const url = new URL(u);
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) {
      if (k.startsWith("utm_") || k === "ref") url.searchParams.delete(k);
    }
    url.searchParams.sort();
    return url.toString();
  } catch {
    return u;
  }
}

export async function loadEvidence(ids: string[]) {
  if (!ids.length) return [];
  return db.select({
    articleId: articleSources.articleId, claim: articleSources.claim,
    url: sources.url,
    excerpt: sql<string | null>`coalesce(${articleSources.excerpt}, ${sources.rawExcerpt})`,
  }).from(articleSources)
    .innerJoin(sources, eq(articleSources.sourceId, sources.id))
    .where(inArray(articleSources.articleId, ids));
}

// Match complete figures rather than counting "12" in "120". Ignore link
// destinations, markup and numbered Markdown list markers, not visible text.
export function figures(text: string) {
  const visible = text
    .replace(/https?:\/\/[^\s)]+/gi, " ")
    .replace(/<[^>\n]+>/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/٫/g, ".").replace(/٬/g, "").replace(/٪/g, "%")
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1")
    .replace(/(\d)\s+%/g, "$1%");
  return new Set(visible.match(/\d+(?:\.\d+)*%?/g) ?? []);
}

export function assessNews(text: string, evidence: Evidence[]) {
  const errors: string[] = [];
  const urls = new Set<string>();
  const hosts = new Set<string>();
  const covered = new Set<string>();
  const unsupported = new Set<string>();
  for (const [i, row] of evidence.entries()) {
    const url = normalizeUrl(row.url);
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) {
      errors.push(`رابط غير صالح للإسناد رقم ${i + 1}.`);
      continue;
    }
    if (!row.claim.trim() || !row.excerpt?.trim()) {
      errors.push(`الإسناد رقم ${i + 1} يحتاج ادعاءً ومقتطفًا.`);
      continue;
    }
    urls.add(url);
    hosts.add(new URL(url).hostname.replace(/^www\./, ""));
    const numbers = figures(row.excerpt);
    numbers.forEach(n => covered.add(n));
    for (const n of figures(row.claim)) if (!numbers.has(n)) unsupported.add(n);
  }
  if (urls.size < 2) errors.push("اربط الخبر بمصدرين مختلفين على الأقل، مع ادعاء ومقتطف لكل مصدر.");
  for (const n of figures(text)) if (!covered.has(n)) unsupported.add(n);
  if (unsupported.size) errors.push(`أرقام تحتاج إلى دليل في المقتطفات: ${[...unsupported].slice(0, 15).join("، ")}`);
  // Distinct hosts are a minimum for unattended publication, never proof
  // that two publishers did their own reporting.
  return { errors, needsReview: urls.size >= 2 && hosts.size < 2 };
}
