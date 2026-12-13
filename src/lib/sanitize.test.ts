import { describe, it, expect } from "vitest";
import { losesInlineImage, slugify, sanitizeArticleHtml, renderMarkdown } from "@/lib/sanitize";

describe("slugify", () => {
  it("produces a lowercase hyphenated latin slug", () => {
    expect(slugify("OpenAI Agent Update!")).toBe("openai-agent-update");
  });

  it("falls back to a generated id for non-latin input", () => {
    expect(slugify("وكلاء")).toMatch(/^a[0-9a-z]+$/);
  });
});

describe("sanitizeArticleHtml", () => {
  it("removes <script>", () => {
    expect(sanitizeArticleHtml("<p>hi</p><script>alert(1)</script>")).not.toContain(
      "<script",
    );
  });

  it("removes event handlers", () => {
    expect(sanitizeArticleHtml('<img src="x" onerror="alert(1)">')).not.toContain(
      "onerror",
    );
  });

  it("forces safe rel/target on links", () => {
    const out = sanitizeArticleHtml('<a href="https://example.com">x</a>');
    expect(out).toContain("noopener");
    expect(out).toContain('target="_blank"');
  });

  it("drops javascript: URLs", () => {
    expect(sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>')).not.toContain(
      "javascript:",
    );
  });
});

describe("renderMarkdown", () => {
  it("renders markdown and sanitizes embedded HTML", async () => {
    const html = await renderMarkdown("## العنوان\n\nنص <script>bad()</script>");
    expect(html).toContain("<h2");
    expect(html).not.toContain("<script");
  });
});

describe("inline article images", () => {
  const base = "https://res.cloudinary.com/i1ao4qot/image/upload/";
  const url = base + "v123/guides/01_%D8%A3.webp";
  const image = '<img src="' + url + '" alt="رسم توضيحي">';

  it("keeps Markdown images, descriptions and safe loading attributes", async () => {
    const html = await renderMarkdown('![رسم توضيحي](' + url + ')');
    expect(html).toContain('src="' + url + '"');
    expect(html).toContain('alt="رسم توضيحي"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
  });

  it("removes arbitrary attributes even on trusted images", () => {
    const html = sanitizeArticleHtml(image.replace(">", ' srcset="other" onerror="x" style="color:red">'));
    expect(html).toContain("<img");
    expect(html).not.toMatch(/srcset|onerror|style=/);
    expect(sanitizeArticleHtml(image.replace("رسم توضيحي", " "))).not.toContain("<img");
  });

  it.each([
    url.replace("i1ao4qot", "another-cloud"),
    url.replace("https:", "http:"),
    url.replace("cloudinary.com", "cloudinary.com.example.org"),
    url.replace("upload", "fetch"),
    base + "v123/demo.svg",
    base + "v123/%2e%2e/other.png",
    base + "v123/bad%encoding.jpg",
    "https://example.org/other.jpg",
  ])("rejects unsupported sources (%s)", (src) => {
    expect(sanitizeArticleHtml(image.replace(url, src))).not.toContain("<img");
  });

  it("checks rendered HTML including duplicate, replaced and HTML-only images", async () => {
    const next = await renderMarkdown('![رسم توضيحي](' + url + ')');
    expect(losesInlineImage(image, next)).toBe(false);
    expect(losesInlineImage(image + image, next)).toBe(true);
    expect(losesInlineImage(image, next.replace("01_", "02_"))).toBe(true);
    expect(losesInlineImage(image, await renderMarkdown("نص فقط"))).toBe(true);
    expect(losesInlineImage(image, await renderMarkdown("`" + image + "`"))).toBe(true);
    expect(losesInlineImage(null, next)).toBe(false);
  });
});
