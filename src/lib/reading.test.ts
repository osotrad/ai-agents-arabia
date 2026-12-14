import { describe, expect, it } from "vitest";
import { readingIndex } from "./reading";
import { lessonPosition } from "./lessons";

describe("reading index", () => {
  const group = "<h2>قسم</h2>".repeat(3);
  it("does not clutter short articles or count empty headings", () => {
    const body = group + "<h2>  </h2>";
    expect(readingIndex(body)).toEqual({ html: body, sections: [] });
  });
  it("preserves nested markup, images and escaped text, including repeated headings", () => {
    const image = '<img src="test" alt="اختبار">';
    const title = "<strong>درس</strong> <code>A &amp; B</code> &lt;a&gt;";
    const { html, sections } = readingIndex(group + image + "<h2>" + title + "</h2>");
    expect(html).toContain(image);
    expect(html).toContain(title);
    expect(sections[3].label).toBe("درس A & B <a>");
    expect(new Set(sections.map(s => s.id)).size).toBe(4);
    for (const s of sections) expect(html).toContain(`id="${s.id}"`);
  });
  it("preserves valid local and remote links and unwraps a broken quote link", () => {
    const links = '<a href="#reading-section-1">هنا</a><a href="/news/test">نص</a>';
    const { html } = readingIndex(group + group + links + '<a href="#absent" target="_blank">مرجع</a>');
    expect(html).toContain(links + "مرجع");
  });
});

describe("lesson navigation", () => {
  const list = ["z", "a", "b"].map(id => ({ id, path: "/news/" + id, titleAr: id, excerptAr: null }));
  it("uses the curated order with no wraparound", () => {
    expect(lessonPosition("n8n", "z", list)?.previous).toBeUndefined();
    expect(lessonPosition("langchain", "a", list)).toMatchObject({
      index: 1, total: 3, previous: list[0], next: list[2],
    });
    expect(lessonPosition("n8n", "b", list)?.next).toBeUndefined();
  });
  it("omits navigation on labels, missing articles and singletons", () => {
    expect(lessonPosition("other", "z", list)).toBeNull();
    expect(lessonPosition("n8n", "unknown", list)).toBeNull();
    expect(lessonPosition("n8n", "z", list.slice(0, 1))).toBeNull();
  });
});
