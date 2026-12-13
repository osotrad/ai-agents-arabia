import { describe, expect, it } from "vitest";
import { assessNews, figures } from "./editorial";
import { validateArticleInput } from "./content";
import type { ArticleInput } from "./schemas";

const input: ArticleInput = {
  titleAr: "أعلنت الشركة عن مشروع جديد",
  bodyMd: "بلغت نسبة التحسّن ٣٠٪. [الدراسة](https://example.com/2026/123)",
  type: "news", status: "published",
  sources: [
    { url: "https://example.com/a", excerpt: "Improvement of 30%." },
    { url: "https://example.org/b", excerpt: "تحسّنت النتيجة بنسبة ٣٠٪." },
  ],
  claims: [{ claim: "تحسن بنسبة ٣٠٪", sourceIndex: 0 }, { claim: "تحسّنت النتيجة", sourceIndex: 1 }],
};

describe("publication policy", () => {
  it("allows drafts without evidence and blocks their direct publication", () => {
    const incomplete = { ...input, sources: [], claims: [] };
    expect(validateArticleInput({ ...incomplete, status: "draft" }).errors).toEqual([]);
    expect(validateArticleInput(incomplete).errors.length).toBeGreaterThan(0);
  });
  it("requires real claim links, not just a source list", () => {
    expect(validateArticleInput(input).errors).toEqual([]);
    expect(validateArticleInput({ ...input, claims: input.claims.slice(0, 1) }).errors.length).toBeGreaterThan(0);
  });
  it("requires nonblank excerpts", () => {
    expect(validateArticleInput({ ...input, sources: input.sources.map(s => ({ ...s, excerpt: "  " })) }).errors.length).toBeGreaterThan(0);
  });
  it("requests manual verification for two URLs on a single host", () => {
    const same = input.sources.map((s, i) => ({ ...s, url: "https://example.com/" + i }));
    expect(validateArticleInput({ ...input, sources: same }).errors.join()).toContain("نطاق واحد");
  });
  it("catches numeric differences in title and per claim even if another source has the number", () => {
    const links = [{ url: "https://a.test", claim: "بلغت ١٢", excerpt: "120" },
      { url: "https://b.test", claim: "بلغت ١٢", excerpt: "12" }];
    expect(assessNews("١٢", links).errors.join()).toContain("12");
    expect(validateArticleInput({ ...input, titleAr: "نمو بنسبة ٣٪" }).errors.join()).toContain("3%");
  });
  it("folds Arabic and Persian digits while excluding Markdown targets and list numbers", () => {
    expect([...figures("1. بلغت ١٢٫٥٪ و ۲٬۰۰۰ [هنا](/2026/test)")]).toEqual(["12.5%", "2000"]);
  });
  it("ignores Arabic list markers while preserving real counts", () => {
    expect([...figures("١. استُخدم المنتج ١١ مرة")]).toEqual(["11"]);
  });
  it("does not count tracking variants as two sources", () => {
    const copies = [input.sources[0], { ...input.sources[0], url: "https://example.com/a?utm_source=a#section" }];
    expect(validateArticleInput({ ...input, sources: copies }).errors.length).toBeGreaterThan(0);
  });
  it("rejects an unsupported figure in the summary", () => {
    expect(validateArticleInput({ ...input, excerptAr: "زيادة بنسبة ٥٠٪" }).errors.join()).toContain("50%");
  });
  it.each(["explainer", "review"] as const)("keeps %s for the review queue", type => {
    expect(validateArticleInput({ ...input, type }).errors.length).toBeGreaterThan(0);
    expect(validateArticleInput({ ...input, type, status: "pending_review" }).errors).toEqual([]);
  });
});
