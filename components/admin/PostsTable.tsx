"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  FilePenLine,
  FileText,
  ImageOff,
  Pencil,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import DeletePostDialog from "@/components/admin/DeletePostDialog";
import PostStatusBadge from "@/components/admin/PostStatusBadge";
import { formatPostDate } from "@/lib/blog/validation";
import type { Post } from "@/lib/supabase/types";

export type AdminPostListItem = Pick<
  Post,
  | "id"
  | "title"
  | "slug"
  | "category"
  | "author"
  | "cover_url"
  | "cover_alt"
  | "status"
  | "is_featured"
  | "created_at"
  | "updated_at"
  | "published_at"
>;

type StatusFilter = "all" | "published" | "draft";
type SortOrder = "updated_desc" | "newest" | "oldest";

export default function PostsTable({
  initialPosts,
}: {
  initialPosts: AdminPostListItem[];
}) {
  const router = useRouter();
  const [posts, setPosts] = useState<AdminPostListItem[]>(initialPosts);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("updated_desc");
  const [deleteTarget, setDeleteTarget] = useState<AdminPostListItem | null>(
    null
  );

  const counts = useMemo(() => {
    const published = posts.filter((p) => p.status === "published").length;
    const draft = posts.filter((p) => p.status === "draft").length;
    return {
      total: posts.length,
      published,
      draft,
    };
  }, [posts]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      const cat = p.category?.trim();
      if (cat) {
        set.add(cat);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    const filtered = posts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) {
        return false;
      }

      if (categoryFilter !== "all") {
        const postCategory = post.category?.trim() || "";
        if (categoryFilter === "__uncategorized__") {
          if (postCategory !== "") {
            return false;
          }
        } else if (postCategory !== categoryFilter) {
          return false;
        }
      }

      if (normalizedSearch) {
        const matchesTitle = post.title
          .toLowerCase()
          .includes(normalizedSearch);
        if (!matchesTitle) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === "newest") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
      if (sortOrder === "oldest") {
        return (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      }
      return (
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    });
  }, [posts, searchQuery, statusFilter, categoryFilter, sortOrder]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    categoryFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setSortOrder("updated_desc");
  };

  const statCards = [
    {
      label: "Total Posts",
      value: counts.total,
      icon: FileText,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      label: "Published",
      value: counts.published,
      icon: CheckCircle2,
      iconBg: "bg-gold/15 text-gold",
    },
    {
      label: "Drafts",
      value: counts.draft,
      icon: FilePenLine,
      iconBg: "bg-amber-100 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-card rounded-2xl border border-border shadow-elegant p-5 flex items-center justify-between gap-4"
          >
            <div>
              <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </p>
              <p className="font-playfair text-3xl font-bold text-primary mt-1">
                {stat.value}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}
            >
              <stat.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-card rounded-2xl border border-border shadow-elegant p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search by Title */}
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search posts by title"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title..."
              className="w-full rounded-lg border border-input bg-background pl-10 pr-8 py-2 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 font-inter text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>

          {/* Category Filter */}
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 font-inter text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            <option value="__uncategorized__">Uncategorized</option>
          </select>

          {/* Sort */}
          <select
            aria-label="Sort posts"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 font-inter text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="updated_desc">Sort: Recently Updated</option>
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-inter text-slate">
            <span>
              Showing {filteredPosts.length} of {posts.length} articles
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-primary hover:text-gold transition-colors"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Posts List */}
      <div className="bg-card rounded-2xl border border-border shadow-elegant overflow-hidden">
        {posts.length === 0 ? (
          <div className="p-10 sm:p-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <h2 className="font-playfair text-xl font-semibold text-primary">
              No articles yet
            </h2>
            <p className="font-inter text-sm text-slate mt-2 max-w-md mx-auto">
              Create your first Insights article to start managing drafts and
              published posts.
            </p>
            <Link
              href="/admin/posts/new"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 font-inter text-sm font-semibold text-primary-foreground hover:bg-navy-light transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Create New Post
            </Link>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="font-playfair text-xl font-semibold text-primary">
              No matching articles
            </h2>
            <p className="font-inter text-sm text-slate mt-2">
              Try adjusting your search query or filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-2 font-inter text-sm font-medium text-primary hover:bg-muted transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/60 font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3.5">Cover</th>
                    <th className="px-5 py-3.5">Title</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Author</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Last Updated</th>
                    <th className="px-5 py-3.5">Published</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-inter text-sm">
                  {filteredPosts.map((post) => (
                    <tr
                      key={post.id}
                      className="hover:bg-muted/35 transition-colors"
                    >
                      <td className="px-5 py-3.5 w-24">
                        <div className="w-16 h-11 rounded-lg border border-border bg-muted overflow-hidden flex items-center justify-center shrink-0">
                          {post.cover_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={post.cover_url}
                              alt={post.cover_alt || post.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageOff className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 max-w-[260px]">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/admin/posts/${post.id}/edit`}
                            className="font-medium text-primary hover:text-gold transition-colors line-clamp-1"
                          >
                            {post.title}
                          </Link>
                          {post.is_featured && (
                            <span
                              title="Featured article"
                              className="inline-flex items-center text-gold shrink-0"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          /{post.slug}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {post.category?.trim() || "Uncategorized"}
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {post.author}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <PostStatusBadge status={post.status} />
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {formatPostDate(post.updated_at)}
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {formatPostDate(post.published_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/posts/${post.id}/edit`}
                            aria-label={`Edit ${post.title}`}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-gold hover:text-gold transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <Link
                            href={`/admin/posts/${post.id}/preview`}
                            aria-label={`Preview ${post.title}`}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-slate hover:border-primary/40 hover:text-primary transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(post)}
                            aria-label={`Delete ${post.title}`}
                            className="inline-flex items-center justify-center rounded-full border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-border">
              {filteredPosts.map((post) => (
                <div key={post.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-12 rounded-lg border border-border bg-muted overflow-hidden flex items-center justify-center shrink-0">
                      {post.cover_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={post.cover_url}
                          alt={post.cover_alt || post.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageOff className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/admin/posts/${post.id}/edit`}
                          className="font-inter text-sm font-semibold text-primary break-words"
                        >
                          {post.title}
                        </Link>
                        <PostStatusBadge status={post.status} />
                      </div>
                      <p className="font-inter text-xs text-muted-foreground mt-0.5 truncate">
                        /{post.slug}
                      </p>
                    </div>
                  </div>

                  <div className="font-inter text-xs text-slate flex flex-wrap gap-x-3 gap-y-1">
                    <span>{post.category?.trim() || "Uncategorized"}</span>
                    <span>By {post.author}</span>
                    <span>Updated {formatPostDate(post.updated_at)}</span>
                    {post.published_at && (
                      <span>Published {formatPostDate(post.published_at)}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/admin/posts/${post.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3.5 py-1.5 font-inter text-xs font-semibold text-primary hover:border-gold"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                    <Link
                      href={`/admin/posts/${post.id}/preview`}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3.5 py-1.5 font-inter text-xs font-medium text-slate hover:text-primary"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 font-inter text-xs font-medium text-red-700 hover:bg-red-100 ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <DeletePostDialog
          open={Boolean(deleteTarget)}
          postId={deleteTarget.id}
          postTitle={deleteTarget.title}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(deletedId) => {
            setPosts((prev) => prev.filter((item) => item.id !== deletedId));
            setDeleteTarget(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
