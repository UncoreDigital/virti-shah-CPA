import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Calendar, ExternalLink, Pencil, Sparkles, User } from "lucide-react";
import PostStatusBadge from "@/components/admin/PostStatusBadge";
import { sanitizePostHtml } from "@/lib/blog/sanitize";
import { UUID_REGEX } from "@/lib/blog/server-helpers";
import { formatPostDate } from "@/lib/blog/validation";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Preview Post",
};

export const dynamic = "force-dynamic";

export default async function PreviewAdminPostPage({
  params,
}: {
  params: { id: string };
}) {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  if (!UUID_REGEX.test(params.id)) {
    notFound();
  }

  const { data: post, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", params.id)
    .maybeSingle();

  if (error || !post) {
    notFound();
  }

  const safeContent = sanitizePostHtml(post.content);
  const isLivePublic =
    post.status === "published" &&
    Boolean(post.published_at) &&
    new Date(post.published_at as string).getTime() <= Date.now();

  return (
    <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Preview Bar */}
      <div className="bg-card rounded-2xl border border-border shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/posts"
            className="inline-flex items-center gap-1.5 font-inter text-xs font-medium text-slate hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Posts
          </Link>
          <span className="text-border">|</span>
          <PostStatusBadge status={post.status} />
          {post.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-0.5 font-inter text-xs font-medium text-primary">
              <Sparkles className="w-3 h-3 text-gold" />
              Featured
            </span>
          )}
          <span className="font-inter text-xs text-muted-foreground">
            /blog/{post.slug}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLivePublic && (
            <Link
              href={`/blog/${post.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 font-inter text-xs font-medium text-primary hover:border-gold hover:text-gold transition-colors"
            >
              <span>View Live</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
          <Link
            href={`/admin/posts/${post.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 font-inter text-xs font-semibold text-primary-foreground hover:bg-navy-light transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit Article
          </Link>
        </div>
      </div>

      {/* Rendered Article Preview */}
      <article className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        {post.cover_url && (
          <div className="aspect-[16/9] w-full bg-muted border-b border-border overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.cover_url}
              alt={post.cover_alt || post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-10 space-y-6">
          <div className="space-y-4">
            {post.category?.trim() && (
              <span className="inline-block rounded-full bg-gold/15 px-3 py-1 font-inter text-xs font-semibold uppercase tracking-wider text-primary">
                {post.category.trim()}
              </span>
            )}

            <h1 className="font-playfair text-3xl sm:text-4xl font-bold text-primary leading-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 font-inter text-xs sm:text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-gold" />
                {post.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gold" />
                {post.published_at
                  ? `Published ${formatPostDate(post.published_at)}`
                  : `Updated ${formatPostDate(post.updated_at)}`}
              </span>
            </div>

            {post.excerpt?.trim() && (
              <p className="font-inter text-base text-slate leading-relaxed border-l-2 border-gold pl-4">
                {post.excerpt.trim()}
              </p>
            )}
          </div>

          <hr className="border-border" />

          {safeContent ? (
            <div
              className="blog-prose"
              dangerouslySetInnerHTML={{ __html: safeContent }}
            />
          ) : (
            <p className="font-inter text-sm text-muted-foreground italic">
              This draft does not have body content yet.
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
