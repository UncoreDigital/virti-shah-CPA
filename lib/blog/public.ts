import { createStaticClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/supabase/types";

export type PublicPostSummary = Pick<
  Post,
  | "id"
  | "slug"
  | "title"
  | "excerpt"
  | "category"
  | "author"
  | "cover_url"
  | "cover_alt"
  | "is_featured"
  | "published_at"
  | "updated_at"
>;

export type PublicPostDetail = PublicPostSummary &
  Pick<Post, "content" | "meta_title" | "meta_description">;

export type AdjacentPostLink = Pick<
  Post,
  "id" | "slug" | "title" | "category" | "published_at"
>;

export type SitemapPostEntry = Pick<
  Post,
  "slug" | "published_at" | "updated_at"
>;

const LISTING_COLUMNS =
  "id, slug, title, excerpt, category, author, cover_url, cover_alt, is_featured, published_at, updated_at";

const DETAIL_COLUMNS = `${LISTING_COLUMNS}, content, meta_title, meta_description`;

export async function getPublishedPosts(): Promise<{
  posts: PublicPostSummary[];
  error: boolean;
}> {
  const supabase = createStaticClient();
  if (!supabase) {
    return { posts: [], error: false };
  }

  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select(LISTING_COLUMNS)
    .eq("status", "published")
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Error fetching published posts:", error.message);
    return { posts: [], error: true };
  }

  return { posts: data ?? [], error: false };
}

export async function getPublishedPostBySlug(slug: string): Promise<{
  post: PublicPostDetail | null;
  error: boolean;
}> {
  const supabase = createStaticClient();
  if (!supabase) {
    return { post: null, error: false };
  }

  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select(DETAIL_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .maybeSingle();

  if (error) {
    console.error("Error fetching published post by slug:", error.message);
    return { post: null, error: true };
  }

  return { post: data, error: false };
}

export async function getRelatedPublishedPosts(
  currentId: string,
  category: string | null,
  limit = 3
): Promise<PublicPostSummary[]> {
  const supabase = createStaticClient();
  if (!supabase) {
    return [];
  }

  const nowIso = new Date().toISOString();
  const collected: PublicPostSummary[] = [];

  const trimmedCategory = category?.trim();
  if (trimmedCategory) {
    const { data: sameCategory } = await supabase
      .from("posts")
      .select(LISTING_COLUMNS)
      .eq("status", "published")
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .eq("category", trimmedCategory)
      .neq("id", currentId)
      .order("published_at", { ascending: false })
      .limit(limit);

    if (sameCategory) {
      collected.push(...sameCategory);
    }
  }

  if (collected.length < limit) {
    const remaining = limit - collected.length;
    const excludedIds = [currentId, ...collected.map((item) => item.id)];

    const { data: fallbackPosts } = await supabase
      .from("posts")
      .select(LISTING_COLUMNS)
      .eq("status", "published")
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .not("id", "in", `(${excludedIds.join(",")})`)
      .order("published_at", { ascending: false })
      .limit(remaining);

    if (fallbackPosts) {
      collected.push(...fallbackPosts);
    }
  }

  return collected.slice(0, limit);
}

export async function getAdjacentPublishedPosts(
  currentPublishedAt: string | null,
  currentId: string
): Promise<{
  previous: AdjacentPostLink | null;
  next: AdjacentPostLink | null;
}> {
  const supabase = createStaticClient();
  if (!supabase || !currentPublishedAt) {
    return { previous: null, next: null };
  }

  const nowIso = new Date().toISOString();
  const columns = "id, slug, title, category, published_at";

  const [prevRes, nextRes] = await Promise.all([
    supabase
      .from("posts")
      .select(columns)
      .eq("status", "published")
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .neq("id", currentId)
      .lt("published_at", currentPublishedAt)
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("posts")
      .select(columns)
      .eq("status", "published")
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .neq("id", currentId)
      .gt("published_at", currentPublishedAt)
      .lte("published_at", nowIso)
      .order("published_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    previous: prevRes.data ?? null,
    next: nextRes.data ?? null,
  };
}

export async function getPublishedSitemapEntries(): Promise<SitemapPostEntry[]> {
  const supabase = createStaticClient();
  if (!supabase) {
    return [];
  }

  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select("slug, published_at, updated_at")
    .eq("status", "published")
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Error fetching sitemap blog entries:", error.message);
    return [];
  }

  return data ?? [];
}

export function estimateReadingTimeMinutes(html: string): number {
  const plainText = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!plainText) {
    return 1;
  }

  const wordCount = plainText.split(" ").length;
  return Math.max(1, Math.ceil(wordCount / 220));
}
