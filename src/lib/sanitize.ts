import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

marked.setOptions({ gfm: true, breaks: false });

/**
 * Elements an agent-authored article may contain. Everything else is
 * stripped — this is the trust boundary between LLM output and the DOM.
 */
const ALLOWED_TAGS = [
  "h2",
  "h3",
  "h4",
  "p",
  "img",
  "a",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "blockquote",
  "code",
  "pre",
  "br",
  "hr",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

const SITE_ORIGIN = "https://wokala.vip";

/**
 * True for links that stay on this site: root-relative paths ("/news/x",
 * "/contact?from=x") and absolute URLs on our own origin. Protocol-relative
 * ("//evil.com") and backslash tricks ("/\evil.com") are NOT internal.
 */
function isInternalHref(href: string | undefined): boolean {
  if (!href) return false;
  if (href.startsWith("/")) {
    return !href.startsWith("//") && !href.startsWith("/\\");
  }
  return href === SITE_ORIGIN || href.startsWith(`${SITE_ORIGIN}/`);
}

// Public cloud name, not an API credential. Only direct, versioned uploads
// from this account are embedded. Reject fetch URLs, transformations and SVG.
const IMAGE_ROOT = "https://res.cloudinary.com/i1ao4qot/image/upload/";

function isArticleImage(src: string | undefined): boolean {
  if (!src?.startsWith(IMAGE_ROOT)) return false;
  try {
    const path = decodeURIComponent(src.slice(IMAGE_ROOT.length));
    return /^v[0-9]+\/[\p{L}\p{M}0-9_ /-]+\.(?:webp|jpe?g|png|avif)$/u.test(path);
  } catch {
    return false;
  }
}

/** Count occurrences, including repeated images and legacy HTML-only images. */
function inlineImages(html: string): Map<string, number> {
  const counts = new Map<string, number>();
  sanitizeHtml(html, {
    onOpenTag(name, { src }) {
      if (name === "img" && src) counts.set(src, (counts.get(src) ?? 0) + 1);
    },
  });
  return counts;
}

export function losesInlineImage(previous: string | null, next: string): boolean {
  if (!previous || !/<img\b/i.test(previous)) return false;
  const remaining = inlineImages(next);
  for (const [src, n] of inlineImages(previous)) {
    if ((remaining.get(src) ?? 0) < n) return true;
  }
  return false;
}

/** Sanitize an HTML string produced from markdown. */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "title", "rel", "target"],
      code: ["class"],
      img: ["src", "alt", "loading", "decoding"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    exclusiveFilter: ({ tag, attribs }) =>
      tag === "img" && (!isArticleImage(attribs.src) || !attribs.alt?.trim()),
    transformTags: {
      img: sanitizeHtml.simpleTransform("img", { loading: "lazy", decoding: "async" }),
      a: (tagName, attribs) => {
        // Internal links: plain followed links in the same tab, so they pass
        // link equity and keep readers on the site. Any rel/target an author
        // supplied is dropped.
        if (isInternalHref(attribs.href)) {
          const internal = { ...attribs };
          delete internal.rel;
          delete internal.target;
          return { tagName, attribs: internal };
        }
        // Every other link: force safe external behaviour.
        return {
          tagName,
          attribs: {
            ...attribs,
            rel: "noopener noreferrer nofollow",
            target: "_blank",
          },
        };
      },
    },
    disallowedTagsMode: "discard",
  });
}

/**
 * Render untrusted markdown to sanitized HTML. Raw HTML embedded in the
 * markdown survives `marked`, so sanitization is mandatory, not optional.
 */
export async function renderMarkdown(md: string): Promise<string> {
  const raw = String(await marked.parse(md));
  return sanitizeArticleHtml(raw);
}

/** URL-safe latin slug from any string (Arabic falls back to a hash). */
export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
  if (base.length >= 3) return base;
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return `a${(hash >>> 0).toString(36)}`;
}
