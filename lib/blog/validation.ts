import { hasReadablePostContent, sanitizePostHtml } from "./sanitize";
import { isValidSlug, slugify } from "./slug";

export const BLOG_MEDIA_BUCKET = "blog-media";
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export const DEFAULT_POST_AUTHOR = "Virti Shah CPA";

export const SUGGESTED_CATEGORIES = [
  "Audit & Assurance",
  "Tax Services",
  "Bookkeeping & CAS",
  "AI Implementation",
  "Firm Insights",
  "Regulatory Updates",
] as const;

export type PostSaveIntent = "draft" | "publish" | "unpublish";

export type PostFieldErrors = Partial<
  Record<
    | "title"
    | "slug"
    | "excerpt"
    | "content"
    | "category"
    | "author"
    | "cover_url"
    | "cover_alt"
    | "meta_title"
    | "meta_description",
    string
  >
>;

export interface RawPostInput {
  title?: unknown;
  slug?: unknown;
  excerpt?: unknown;
  content?: unknown;
  category?: unknown;
  author?: unknown;
  cover_url?: unknown;
  cover_alt?: unknown;
  meta_title?: unknown;
  meta_description?: unknown;
  is_featured?: unknown;
}

export interface ValidatedPostData {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: string | null;
  author: string;
  cover_url: string | null;
  cover_alt: string | null;
  meta_title: string | null;
  meta_description: string | null;
  is_featured: boolean;
}

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function nullableString(value: unknown): string | null {
  const cleaned = cleanString(value);
  return cleaned.length > 0 ? cleaned : null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validatePostPayload(
  input: RawPostInput,
  intent: PostSaveIntent
):
  | { ok: true; data: ValidatedPostData }
  | { ok: false; error: string; fieldErrors: PostFieldErrors } {
  const fieldErrors: PostFieldErrors = {};

  const title = cleanString(input.title);
  const rawSlug = cleanString(input.slug);
  const normalizedSlug = slugify(rawSlug || title);
  const excerpt = nullableString(input.excerpt);
  const rawContent = typeof input.content === "string" ? input.content : "";
  const sanitizedContent = sanitizePostHtml(rawContent);
  const category = nullableString(input.category);
  const author = cleanString(input.author) || DEFAULT_POST_AUTHOR;
  const coverUrl = nullableString(input.cover_url);
  const coverAlt = nullableString(input.cover_alt);
  const metaTitle = nullableString(input.meta_title);
  const metaDescription = nullableString(input.meta_description);
  const isFeatured = Boolean(input.is_featured);

  if (!title) {
    fieldErrors.title = "Title is required.";
  } else if (title.length > 200) {
    fieldErrors.title = "Title must be 200 characters or fewer.";
  }

  if (!rawSlug && !title) {
    fieldErrors.slug = "URL slug is required.";
  } else if (!isValidSlug(normalizedSlug)) {
    fieldErrors.slug =
      "URL slug must use lowercase letters, numbers, and hyphens only.";
  }

  if (excerpt && excerpt.length > 500) {
    fieldErrors.excerpt = "Excerpt must be 500 characters or fewer.";
  }

  if (category && category.length > 100) {
    fieldErrors.category = "Category must be 100 characters or fewer.";
  }

  if (author.length > 120) {
    fieldErrors.author = "Author must be 120 characters or fewer.";
  }

  if (coverUrl && !isValidHttpUrl(coverUrl)) {
    fieldErrors.cover_url = "Cover image URL must be a valid HTTP/HTTPS URL.";
  }

  if (coverAlt && coverAlt.length > 250) {
    fieldErrors.cover_alt = "Image alt text must be 250 characters or fewer.";
  }

  if (metaTitle && metaTitle.length > 160) {
    fieldErrors.meta_title = "Meta title must be 160 characters or fewer.";
  }

  if (metaDescription && metaDescription.length > 320) {
    fieldErrors.meta_description =
      "Meta description must be 320 characters or fewer.";
  }

  if (intent === "publish" && !hasReadablePostContent(sanitizedContent)) {
    fieldErrors.content = "Article content is required before publishing.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError =
      Object.values(fieldErrors)[0] || "Please check the highlighted fields.";
    return { ok: false, error: firstError, fieldErrors };
  }

  return {
    ok: true,
    data: {
      title,
      slug: normalizedSlug,
      excerpt,
      content: sanitizedContent,
      category,
      author,
      cover_url: coverUrl,
      cover_alt: coverAlt,
      meta_title: metaTitle,
      meta_description: metaDescription,
      is_featured: isFeatured,
    },
  };
}

export function validateImageFileMeta(file: {
  type: string;
  size: number;
  name?: string;
}): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return "Unsupported image format. Please upload a JPEG, PNG, WebP, AVIF, or GIF image.";
  }

  if (file.size <= 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image size exceeds the 10 MB limit. Please choose a smaller file.";
  }

  return null;
}

export function formatPostDate(dateString: string | null | undefined): string {
  if (!dateString) {
    return "—";
  }

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
