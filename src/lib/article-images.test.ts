import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { reviewArticle, updateArticle } from "@/lib/content";

const existing = {
  id: "legacy",
  type: "news",
  status: "pending_review",
  bodyMd: "نصّ قديم لا يتضمّن الصورة.",
  bodyHtml: '<img src="https://res.cloudinary.com/i1ao4qot/image/upload/v12/a.webp" alt="رسم">',
  version: 1,
};

vi.mock("@/db", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/db")>(),
  db: {
    select: () => ({
      from: () => ({ where: () => ({ limit: async () => [existing] }) }),
    }),
    execute: async () => ({ rows: [{ n: 0 }] }),
    insert: vi.fn(),
    update: vi.fn(),
  },
}));

describe("legacy images are protected before writing a revision or changing status", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["patch", "approve"])("rejects image loss on %s", async (action) => {
    const edits = { bodyMd: existing.bodyMd + " تعديل تجريبي.".repeat(10) };
    const save = action === "patch"
      ? updateArticle(existing.id, edits, "agent")
      : reviewArticle({ articleId: existing.id, action: "approve", sourcesIndependent: true, edits }, "human");

    await expect(save).rejects.toMatchObject({
      code: 409,
      details: { reason: "inline_image_loss" },
    });
    expect(db.insert).not.toHaveBeenCalled();
    expect(db.update).not.toHaveBeenCalled();
  });
});
