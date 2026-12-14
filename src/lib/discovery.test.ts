import { describe, expect, it } from "vitest";
import { archiveHref, archiveType, pageLinks, pageNumber, searchTerms } from "./discovery";

describe("archive navigation", () => {
  it.each(["", "-2", "2.5", "5e2", "0", ["2", "3"], "123456789012"])("ignores invalid pages %s", val => {
    expect(pageNumber(val)).toBe(1);
  });
  it("preserves the type but omits page one", () => {
    expect(archiveHref(1)).toBe("/news");
    expect(archiveHref(1, "news")).toBe("/news?type=news");
    expect(archiveHref(2, "news")).toBe("/news?type=news&page=2");
    expect(archiveType("glossary")).toBeUndefined();
  });
  it("keeps a bounded set with first, previous, current, next and last", () => {
    expect(pageLinks(1, 2)).toEqual([1, 2]);
    expect(pageLinks(10, 99)).toEqual([1, 8, 9, 10, 11, 12, 99]);
  });
});

describe("Arabic and English search", () => {
  it("expands equivalent phrases including vowel marks and elongation", () => {
    expect(searchTerms(" WORKFLOW ")).toEqual(searchTerms("سَـيْر   العَمَل"));
    expect(searchTerms("اتمتة")).toContain("automation");
    expect(searchTerms("لانغ تشين")).toContain("langchain");
  });
  it("keeps literal punctuation and folds Arabic numerals", () => {
    expect(searchTerms("١٠%_")).toEqual(["10%_"]);
    expect(searchTerms(" ـَ ")).toEqual([]);
  });
});
