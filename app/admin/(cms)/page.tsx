import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FilePenLine,
  FileText,
  FolderKanban,
  Inbox,
  Pencil,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import PostStatusBadge from "@/components/admin/PostStatusBadge";
import { formatPostDate } from "@/lib/blog/validation";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";
import type { Post } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

type RecentPostSummary = Pick<
  Post,
  "id" | "title" | "slug" | "category" | "status" | "updated_at" | "published_at"
>;

export default async function AdminDashboardPage() {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  let totalPosts: number | null = null;
  let publishedPosts: number | null = null;
  let draftPosts: number | null = null;
  let recentPosts: RecentPostSummary[] = [];
  let hasQueryError = false;

  let totalEnquiries: number | null = null;
  let newEnquiries: number | null = null;
  let contactedEnquiries: number | null = null;
  let resolvedEnquiries: number | null = null;
  let enquiriesTableReady = true;

  try {
    const [
      totalRes,
      publishedRes,
      draftRes,
      recentRes,
      enqTotalRes,
      enqNewRes,
      enqContactedRes,
      enqResolvedRes,
    ] = await Promise.all([
      supabase.from("posts").select("id", { count: "exact", head: true }),
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("status", "draft"),
      supabase
        .from("posts")
        .select("id, title, slug, category, status, updated_at, published_at")
        .order("updated_at", { ascending: false })
        .limit(5),
      supabase
        .from("contact_enquiries")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("contact_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
      supabase
        .from("contact_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "contacted"),
      supabase
        .from("contact_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "resolved"),
    ]);

    if (
      totalRes.error ||
      publishedRes.error ||
      draftRes.error ||
      recentRes.error
    ) {
      hasQueryError = true;
      console.error("Admin dashboard query error:", {
        total: totalRes.error?.message,
        published: publishedRes.error?.message,
        draft: draftRes.error?.message,
        recent: recentRes.error?.message,
      });
    }

    totalPosts = totalRes.error ? null : (totalRes.count ?? 0);
    publishedPosts = publishedRes.error ? null : (publishedRes.count ?? 0);
    draftPosts = draftRes.error ? null : (draftRes.count ?? 0);
    recentPosts = recentRes.error ? [] : (recentRes.data ?? []);

    if (
      enqTotalRes.error ||
      enqNewRes.error ||
      enqContactedRes.error ||
      enqResolvedRes.error
    ) {
      enquiriesTableReady = false;
    } else {
      totalEnquiries = enqTotalRes.count ?? 0;
      newEnquiries = enqNewRes.count ?? 0;
      contactedEnquiries = enqContactedRes.count ?? 0;
      resolvedEnquiries = enqResolvedRes.count ?? 0;
    }
  } catch (error) {
    hasQueryError = true;
    enquiriesTableReady = false;
    console.error("Admin dashboard unexpected error:", error);
  }

  const statCards = [
    {
      label: "Total Posts",
      value: totalPosts,
      helper: "All articles in your library",
      icon: FileText,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      label: "Published Posts",
      value: publishedPosts,
      helper: "Live articles visible to readers",
      icon: CheckCircle2,
      iconBg: "bg-gold/15 text-gold",
    },
    {
      label: "Draft Posts",
      value: draftPosts,
      helper: "Unpublished works in progress",
      icon: FilePenLine,
      iconBg: "bg-amber-100 text-amber-700",
    },
  ];

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Welcome Header */}
      <section aria-labelledby="dashboard-heading">
        <div>
          <p className="font-inter text-xs font-semibold uppercase tracking-widest text-gold mb-2">
            Blog Management
          </p>
          <h1
            id="dashboard-heading"
            className="font-playfair text-3xl sm:text-4xl font-bold text-primary"
          >
            Welcome Back
          </h1>
          <p className="font-inter text-sm sm:text-base text-slate mt-2 max-w-2xl">
            Manage blog articles, monitor draft and published counts, and keep
            Virti Shah CPA insights current.
          </p>
        </div>
      </section>

      {/* Statistics */}
      <section aria-label="Post statistics">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="bg-card rounded-2xl border border-border shadow-sm p-6 flex items-start justify-between gap-4"
            >
              <div>
                <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </p>
                <p className="font-playfair text-3xl sm:text-4xl font-bold text-primary mt-2">
                  {stat.value === null ? "—" : stat.value}
                </p>
                <p className="font-inter text-xs text-slate mt-1.5">
                  {stat.helper}
                </p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}
              >
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-labelledby="quick-actions-heading">
        <h2
          id="quick-actions-heading"
          className="font-playfair text-xl font-bold text-primary mb-4"
        >
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <Link
            href="/admin/posts/new"
            className="group bg-primary text-primary-foreground rounded-2xl shadow-sm p-6 flex items-center justify-between gap-4 hover:bg-navy-light transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <PlusCircle className="w-5 h-5 text-gold-light" />
              </div>
              <div>
                <h3 className="font-playfair text-lg font-semibold">
                  Create New Post
                </h3>
                <p className="font-inter text-sm text-primary-foreground/80 mt-1">
                  Draft and publish a new article for CPA firm leaders.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0 text-gold-light transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/admin/posts"
            className="group bg-card text-card-foreground rounded-2xl border border-border shadow-sm p-6 flex items-center justify-between gap-4 hover:border-gold/60 transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-gold/10 flex items-center justify-center shrink-0">
                <FolderKanban className="w-5 h-5 text-gold" />
              </div>
              <div>
                <h3 className="font-playfair text-lg font-semibold text-primary">
                  Manage All Posts
                </h3>
                <p className="font-inter text-sm text-slate mt-1">
                  Browse, filter, edit, or update status across all articles.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* Recent Posts */}
      <section aria-labelledby="recent-posts-heading">
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="recent-posts-heading"
                className="font-playfair text-xl font-bold text-primary"
              >
                Recent Posts
              </h2>
              <p className="font-inter text-xs sm:text-sm text-slate mt-0.5">
                Latest five updated articles
              </p>
            </div>
            <Link
              href="/admin/posts"
              className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary hover:text-gold transition-colors"
            >
              <span>Manage all posts</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {hasQueryError ? (
            <div
              role="alert"
              className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-red-50/60"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-inter text-sm font-semibold text-red-900">
                    Unable to load post data
                  </h3>
                  <p className="font-inter text-sm text-red-800 mt-1">
                    There was a problem querying the Supabase posts table.
                    Please verify database connectivity and permissions, then
                    try again.
                  </p>
                </div>
              </div>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-4 py-2 font-inter text-xs font-semibold text-red-800 hover:bg-red-50 transition-colors shrink-0 self-start sm:self-center"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </Link>
            </div>
          ) : recentPosts.length === 0 ? (
            <div className="p-10 sm:p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-playfair text-xl font-semibold text-primary">
                No posts yet
              </h3>
              <p className="font-inter text-sm text-slate mt-2 max-w-md mx-auto">
                Your blog library is currently empty. Create your first article
                to get started.
              </p>
              <Link
                href="/admin/posts/new"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 font-inter text-sm font-semibold text-primary-foreground hover:bg-navy-light transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Create New Post
              </Link>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/60 font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-6 py-3.5">Title</th>
                      <th className="px-6 py-3.5">Category</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Last Updated</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-inter text-sm">
                    {recentPosts.map((post) => (
                      <tr
                        key={post.id}
                        className="hover:bg-muted/40 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            href={`/admin/posts/${post.id}/edit`}
                            className="font-medium text-primary hover:text-gold transition-colors line-clamp-1"
                          >
                            {post.title}
                          </Link>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            /blog/{post.slug}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-slate whitespace-nowrap">
                          {post.category?.trim() || "Uncategorized"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <PostStatusBadge status={post.status} />
                        </td>
                        <td className="px-6 py-4 text-slate whitespace-nowrap">
                          {formatPostDate(post.updated_at)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/admin/posts/${post.id}/preview`}
                              aria-label={`Preview ${post.title}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-slate hover:border-primary/40 hover:text-primary transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Preview
                            </Link>
                            <Link
                              href={`/admin/posts/${post.id}/edit`}
                              aria-label={`Edit ${post.title}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-primary hover:border-gold hover:text-gold transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile & Tablet List */}
              <div className="md:hidden divide-y divide-border">
                {recentPosts.map((post) => (
                  <div key={post.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-inter text-sm font-semibold text-primary break-words">
                          {post.title}
                        </h3>
                        <p className="font-inter text-xs text-muted-foreground mt-0.5 truncate">
                          /blog/{post.slug}
                        </p>
                      </div>
                      <PostStatusBadge status={post.status} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="font-inter text-xs text-slate space-x-2">
                        <span>{post.category?.trim() || "Uncategorized"}</span>
                        <span aria-hidden="true">·</span>
                        <span>Updated {formatPostDate(post.updated_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/posts/${post.id}/preview`}
                          aria-label={`Preview ${post.title}`}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 font-inter text-xs font-medium text-slate hover:text-primary"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </Link>
                        <Link
                          href={`/admin/posts/${post.id}/edit`}
                          aria-label={`Edit ${post.title}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 font-inter text-xs font-semibold text-primary hover:border-gold hover:text-gold transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Contact Enquiries Summary */}
      <section aria-labelledby="enquiries-summary-heading">
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Inbox className="w-4 h-4" />
              </div>
              <div>
                <h2
                  id="enquiries-summary-heading"
                  className="font-playfair text-xl font-bold text-primary"
                >
                  Contact Enquiries Summary
                </h2>
                <p className="font-inter text-xs sm:text-sm text-slate mt-0.5">
                  Lead status breakdown from the website contact form
                </p>
              </div>
            </div>
            <Link
              href="/admin/enquiries"
              className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary hover:text-gold transition-colors"
            >
              <span>Manage enquiries</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="p-6">
            {!enquiriesTableReady ? (
              <p className="font-inter text-sm text-slate">
                Contact enquiries will appear here once the{" "}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                  contact_enquiries
                </code>{" "}
                SQL migration is applied in Supabase.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: "Total Enquiries", value: totalEnquiries },
                  { label: "New", value: newEnquiries },
                  { label: "Contacted", value: contactedEnquiries },
                  { label: "Resolved", value: resolvedEnquiries },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-border bg-muted/40 p-4"
                  >
                    <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="font-playfair text-2xl font-bold text-primary mt-1.5">
                      {item.value === null ? "—" : item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
