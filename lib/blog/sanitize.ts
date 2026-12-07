import sanitizeHtml from "sanitize-html";

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "h1",
    "h2",
    "h3",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "del",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
    "img",
    "hr",
    "code",
    "pre",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title", "width", "height"],
    p: ["style"],
    h1: ["style"],
    h2: ["style"],
    h3: ["style"],
  },
  allowedStyles: {
    p: {
      "text-align": [/^left$/, /^center$/, /^right$/, /^justify$/],
    },
    h1: {
      "text-align": [/^left$/, /^center$/, /^right$/, /^justify$/],
    },
    h2: {
      "text-align": [/^left$/, /^center$/, /^right$/, /^justify$/],
    },
    h3: {
      "text-align": [/^left$/, /^center$/, /^right$/, /^justify$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {
    img: ["http", "https"],
  },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const nextAttribs = { ...attribs };
      if (nextAttribs.target === "_blank") {
        nextAttribs.rel = "noopener noreferrer";
      } else {
        delete nextAttribs.target;
      }
      return { tagName, attribs: nextAttribs };
    },
  },
};

/**
 * Sanitizes TipTap HTML output before persisting to Supabase or rendering.
 */
export function sanitizePostHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") {
    return "";
  }
  return sanitizeHtml(rawHtml, SANITIZE_OPTIONS).trim();
}

/**
 * Checks whether sanitized HTML contains meaningful content (text or images).
 */
export function hasReadablePostContent(html: string): boolean {
  if (!html) {
    return false;
  }

  if (/<img\b[^>]*\bsrc=["']https?:\/\//i.test(html)) {
    return true;
  }

  const plainText = sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return plainText.length > 0;
}
