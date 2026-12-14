import { and, count, desc, eq, ne, sql, type SQL } from "drizzle-orm";
import { articles, db, publicArticlePath } from "@/db";
import { ARTICLE_TYPES } from "./format";

type ArticleType = typeof articles.$inferSelect.type;
export const PAGE_SIZE = 24;

export function archiveType(value: unknown) {
  return ARTICLE_TYPES.find(type => type === value);
}

export function pageNumber(value: unknown): number {
  if (typeof value !== "string" || !/^[1-9]\d{0,7}$/.test(value)) return 1;
  return Number(value);
}

export function archiveHref(page: number, type?: string) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/news?${params}` : "/news";
}

// Keep first, last and neighbouring pages accessible even in a large archive.
export function pageLinks(current: number, total: number) {
  const pages = new Set([1, total]);
  for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++) {
    pages.add(i);
  }
  return [...pages].sort((a, b) => a - b);
}

export async function archiveCounts() {
  const rows = await db.select({ type: articles.type, n: count() }).from(articles)
    .where(and(eq(articles.status, "published"), ne(articles.type, "glossary")))
    .groupBy(articles.type);
  return new Map(rows.map(row => [row.type, row.n]));
}

const aliases = [
  ["workflow", "workflows", "سير العمل", "سير عمل", "تدفق العمل"],
  ["automation", "أتمتة"],
  ["langchain", "لانغ تشين", "لانج تشين"],
  ["langgraph", "لانغ غراف", "لانج جراف"],
  ["ai agents", "وكلاء الذكاء الاصطناعي"],
];

// Use the same folding on the query and the stored text. translate() drops
// the extra characters (tatweel and vowel marks) without changing storage.
const from = "أإآٱى٠١٢٣٤٥٦٧٨٩ـًٌٍَُِّْٰ";
const to = "ااااي0123456789";
function fold(s: string) {
  return Array.from(s.trim().toLowerCase(), ch => {
    const i = from.indexOf(ch);
    return i < 0 ? ch : to[i] ?? "";
  }).join("");
}

export function searchTerms(query: string) {
  const q = fold(query).replace(/\s+/g, " ");
  if (!q) return [];
  const terms = aliases.find(group => group.some(term => fold(term) === q)) ?? [q];
  return [...new Set(terms.map(fold))];
}

export async function searchPublished(opts: { q: string; type?: ArticleType; limit?: number }) {
  const terms = searchTerms(opts.q);
  if (!terms.length) return [];
  const match = (field: SQL) => sql`(${sql.join(terms.map(term =>
    sql`strpos(lower(translate(${field}, ${from}, ${to})), ${term}) > 0`
  ), sql` or `)})`;
  const title = match(sql`${articles.titleAr}`);
  const excerpt = match(sql`${articles.excerptAr}`);
  const body = match(sql`${articles.bodyMd}`);
  return db.select({
    id: articles.id,
    path: publicArticlePath,
    imageUrl: articles.imageUrl,
    slug: articles.slug,
    titleAr: articles.titleAr,
    excerptAr: articles.excerptAr,
    type: articles.type,
    publishedAt: articles.publishedAt,
  }).from(articles)
    .where(and(
      eq(articles.status, "published"),
      opts.type && eq(articles.type, opts.type),
      sql`(${title} or ${excerpt} or ${body})`,
    ))
    .orderBy(
      sql`case when ${title} then 0 when ${excerpt} then 1 else 2 end`,
      sql`case when ${articles.type} = 'explainer' then 0 else 1 end`,
      desc(articles.publishedAt), desc(articles.id),
    )
    .limit(Math.min(Math.max(opts.limit ?? 20, 1), 50));
}
