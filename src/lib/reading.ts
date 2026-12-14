import sanitizeHtml from "sanitize-html";

// Input is the existing sanitized body. Preserve inline images and formatting
// verbatim. Only the plain <h2> elements produced by the article sanitizer
// get new IDs, never arbitrary attributes supplied by an author.
export function readingIndex(body: string) {
  const sections: { id: string; label: string }[] = [];
  const html = body.replace(/<h2>([\s\S]*?)<\/h2>/gi, (heading, content: string) => {
    const label = sanitizeHtml(content, { allowedTags: [], allowedAttributes: {} })
      .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&")
      .replace(/\s+/g, " ").trim();
    if (!label) return heading;
    const id = `reading-section-${sections.length + 1}`;
    sections.push({ id, label });
    return `<h2 id="${id}" tabindex="-1">${content}</h2>`;
  });
  if (sections.length < 4) return { html: body, sections: [] };
  // Some imported quotations contain links to fragments on the original
  // publisher's page. Leave the words intact when the target is absent here.
  const ids = new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]));
  const linked = html.replace(/<a href="#([\w-]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (anchor, id: string, text: string) => ids.has(id) ? anchor : text);
  return { html: linked, sections };
}
