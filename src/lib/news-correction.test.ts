import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { POST } from "@/app/api/admin/news-correction/route";
import { correctPublishedNews } from "./news-correction";
import { newsCorrectionSchema, type NewsCorrection } from "./schemas";
import { loadEvidence } from "./editorial";
import { authenticateAdmin } from "./auth";
import { revalidateArticle } from "./revalidate";

const story = {
  id: "00000000-0000-4000-8000-000000000001", slug: "story", type: "news",
  titleAr: "العنوان السابق", excerptAr: null, version: 3,
  status: "published", bodyMd: "تجربة تحرير خبر منشور. ".repeat(5),
  bodyHtml: '<img src="https://res.cloudinary.com/i1ao4qot/image/upload/v12/a.webp" alt="رسم">',
};
const input: NewsCorrection = {
  articleId: story.id, version: 3, titleAr: "عنوان أدق للاتفاق",
  sourcesIndependent: true, whatChanged: "عدّلنا العنوان لتوضيح نطاق الاتفاق.",
  evidence: [
    { url: "https://one.test/a", claim: "توقيع الاتفاق", excerpt: "وقع الطرفان الاتفاق" },
    { url: "https://two.test/b", claim: "موعد التوقيع", excerpt: "وقع الطرفان أمس" },
  ],
};

vi.mock("@/db", async original => ({
  ...await original<typeof import("@/db")>(),
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [story] }) }) }),
    execute: vi.fn(),
  },
}));
vi.mock("./revalidate", () => ({ revalidateArticle: vi.fn() }));
vi.mock("./editorial", async original => ({
  ...await original<typeof import("./editorial")>(), loadEvidence: vi.fn(),
}));
vi.mock("./auth", () => ({ authenticateAdmin: vi.fn(() => null) }));

describe("published news corrections", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated writes before reading the body", async () => {
    const res = await POST(new Request("http://localhost/api/admin/news-correction", { method: "POST" }));
    expect(res.status).toBe(401);
  });

  it("keeps SQL parameters out of logs and responses on write failure", async () => {
    vi.mocked(authenticateAdmin).mockReturnValueOnce({ actor: "human", via: "admin" });
    vi.mocked(db.execute).mockRejectedValueOnce(new Error("params: private-excerpt"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await POST(new Request("http://localhost/api/admin/news-correction", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input),
      }));
      expect(res.status).toBe(500);
      expect(await res.text()).not.toContain("private-excerpt");
      expect(JSON.stringify(log.mock.calls)).not.toContain("private-excerpt");
      expect(revalidateArticle).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it.each([
    { sourcesIndependent: false }, { whatChanged: "     " }, { version: undefined },
    { status: "draft" }, { evidence: input.evidence.slice(1) },
    { evidence: [{ ...input.evidence[0], excerpt: "   " }, input.evidence[1]] },
  ])("requires a strict, confirmed, versioned submission", patch => {
    expect(newsCorrectionSchema.safeParse({ ...input, ...patch }).success).toBe(false);
  });

  it.each([
    { titleAr: "توقيع ١٢ اتفاقية" }, { excerptAr: "وُقّعت ٣ اتفاقيات" },
    { evidence: [input.evidence[0], { ...input.evidence[1], claim: "توقيع ٤ اتفاقيات" }] },
    { evidence: [...input.evidence, { ...input.evidence[0], url: "https://one.test/a?utm_id=2" }] },
  ])("rejects unmatched figures or duplicate evidence before writing", async patch => {
    await expect(correctPublishedNews({ ...input, ...patch })).rejects.toMatchObject({ code: 422 });
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("rejects stale versions and image loss", async () => {
    await expect(correctPublishedNews({ ...input, version: 2 })).rejects.toMatchObject({ code: 409 });
    await expect(correctPublishedNews({ ...input, bodyMd: story.bodyMd + "نص" }))
      .rejects.toMatchObject({ code: 409, details: { reason: "inline_image_loss" } });
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("does not publish a notice when only the order of evidence changed", async () => {
    vi.mocked(loadEvidence).mockResolvedValueOnce(input.evidence.map(row => ({ ...row, articleId: story.id })).reverse());
    await expect(correctPublishedNews({ ...input, titleAr: undefined })).rejects.toMatchObject({ code: 422 });
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("does not invalidate on a lost version race", async () => {
    vi.mocked(db.execute).mockResolvedValueOnce({ rows: [] } as never);
    await expect(correctPublishedNews(input)).rejects.toMatchObject({ code: 409 });
    expect(revalidateArticle).not.toHaveBeenCalled();
  });

  it("uses one write for title-only corrections without rendering the legacy body", async () => {
    vi.mocked(db.execute).mockResolvedValueOnce({ rows: [{ version: 4 }] } as never);
    await expect(correctPublishedNews(input)).resolves.toEqual({ slug: story.slug, version: 4 });
    expect(db.execute).toHaveBeenCalledTimes(1);
    expect(revalidateArticle).toHaveBeenCalledWith(story.slug);
  });
});
