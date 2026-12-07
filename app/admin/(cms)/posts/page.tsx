import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, PlusCircle, RefreshCw } from "lucide-react";
import PostsTable, {
  type AdminPostListItem,
} from "@/components/admin/PostsTable";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "All Posts",
};

export const dynamic = "force-dynamic";

export default async function AdminPostsPage() {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  let posts: AdminPostListItem[] = [];
  let hasQueryError = false;

  try {
    const { data, error } = await supabase
      .from("posts")
      .select(
        "id, title, slug, category, author, cover_url, cover_alt, status, is_featured, created_at, updated_at, published_at"
      )
      .order("updated_at", { ascending: false });

    if (error) {
      hasQueryError = true;
      console.error("Admin posts list query error:", error.message);
    } else {
      posts = data ?? [];
    }
  } catch (error) {
    hasQueryError = true;
    console.error("Admin posts list unexpected error:", error);
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-inter text-xs font-semibold uppercase tracking-widest text-gold mb-1.5">
            Content Library
          </p>
          <h1 className="font-playfair text-3xl sm:text-4xl font-bold text-primary">
            All Posts
          </h1>
          <p className="font-inter text-sm text-slate mt-1.5">
            Search, filter, preview, edit, or delete blog articles.
          </p>
        </div>

        <Link
          href="/admin/posts/new"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-inter text-sm font-semibold text-primary-foreground hover:bg-navy-light shadow-sm transition-colors self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Post
        </Link>
      </div>

      {hasQueryError ? (
        <div
          role="alert"
          className="bg-card rounded-2xl border border-red-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-inter text-sm font-semibold text-red-900">
                Unable to load posts
              </h2>
              <p className="font-inter text-sm text-red-800 mt-1">
                There was a problem querying the Supabase posts table. Please
                check your connection and permissions, then retry.
              </p>
            </div>
          </div>
          <Link
            href="/admin/posts"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-4 py-2 font-inter text-xs font-semibold text-red-800 hover:bg-red-50 transition-colors shrink-0 self-start sm:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Link>
        </div>
      ) : (
        <PostsTable initialPosts={posts} />
      )}
    </div>
  );
}
