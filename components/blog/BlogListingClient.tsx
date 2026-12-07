"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Search, Sparkles, User, X } from "lucide-react";
import BlogCoverImage from "@/components/blog/BlogCoverImage";
import type { PublicPostSummary } from "@/lib/blog/public";
import { formatPostDate } from "@/lib/blog/validation";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6;

export default function BlogListingClient({
  posts,
}: {
  posts: PublicPostSummary[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((post) => {
      const cat = post.category?.trim();
      if (cat) {
        set.add(cat);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [posts]);

  const isDefaultView =
    searchQuery.trim() === "" && selectedCategory === "all";

  const featuredPost = useMemo(() => {
    if (!isDefaultView) {
      return null;
    }
    return posts.find((post) => post.is_featured) ?? null;
  }, [posts, isDefaultView]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return posts.filter((post) => {
      if (featuredPost && post.id === featuredPost.id) {
        return false;
      }

      if (selectedCategory !== "all") {
        if ((post.category?.trim() || "") !== selectedCategory) {
          return false;
        }
      }

      if (q) {
        const haystack = [
          post.title,
          post.excerpt ?? "",
          post.category ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [posts, featuredPost, selectedCategory, searchQuery]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setVisibleCount(PAGE_SIZE);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setVisibleCount(PAGE_SIZE);
  };

  if (posts.length === 0) {
    return (
      <section className="section-padding">
        <div className="container-wide">
          <div className="max-w-2xl mx-auto bg-card rounded-3xl border border-border shadow-elegant p-10 sm:p-14 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-5">
              <BookOpen className="w-7 h-7 text-primary" />
            </div>
            <h2 className="font-playfair text-2xl sm:text-3xl font-bold text-primary">
              Articles Coming Soon
            </h2>
            <p className="font-inter text-slate mt-3 leading-relaxed">
              We are preparing practical guides and technical insights on audit
              quality, tax season capacity, and accounting workflows for U.S.
              CPA firms.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/services" className="btn-navy text-sm">
                Explore Our Services
              </Link>
              <Link href="/contact" className="btn-outline-gold text-sm">
                Contact Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section-padding">
      <div className="container-wide space-y-12">
        {/* Search & Category Controls */}
        <div className="bg-card rounded-2xl border border-border shadow-elegant p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search blog articles"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search articles by title, topic, or category..."
                className="w-full rounded-xl border border-input bg-background pl-10 pr-9 py-2.5 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="font-inter text-xs sm:text-sm text-muted-foreground">
              {posts.length} {posts.length === 1 ? "published article" : "published articles"}
            </p>
          </div>

          {categories.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by category"
            >
              <button
                type="button"
                onClick={() => handleCategorySelect("all")}
                aria-pressed={selectedCategory === "all"}
                className={cn(
                  "rounded-full px-4 py-1.5 font-inter text-xs sm:text-sm font-medium transition-colors",
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-slate hover:text-primary hover:bg-muted/80"
                )}
              >
                All Topics
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategorySelect(category)}
                  aria-pressed={selectedCategory === category}
                  className={cn(
                    "rounded-full px-4 py-1.5 font-inter text-xs sm:text-sm font-medium transition-colors",
                    selectedCategory === category
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-slate hover:text-primary hover:bg-muted/80"
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Featured Article */}
        {featuredPost && (
          <article className="bg-card rounded-3xl border border-border shadow-elegant overflow-hidden grid lg:grid-cols-12">
            <Link
              href={`/blog/${featuredPost.slug}`}
              className="lg:col-span-6 relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] bg-muted overflow-hidden block"
            >
              <BlogCoverImage
                src={featuredPost.cover_url}
                alt={featuredPost.cover_alt || featuredPost.title}
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                className="transition-transform duration-500 hover:scale-[1.03]"
              />
            </Link>

            <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 font-inter text-xs font-semibold uppercase tracking-wider text-primary">
                  <Sparkles className="w-3.5 h-3.5 text-gold" />
                  Featured
                </span>
                {featuredPost.category?.trim() && (
                  <span className="rounded-full border border-border bg-muted px-3 py-1 font-inter text-xs font-medium text-slate">
                    {featuredPost.category.trim()}
                  </span>
                )}
              </div>

              <h2 className="font-playfair text-2xl sm:text-3xl font-bold text-primary leading-tight">
                <Link
                  href={`/blog/${featuredPost.slug}`}
                  className="hover:text-gold transition-colors"
                >
                  {featuredPost.title}
                </Link>
              </h2>

              {featuredPost.excerpt?.trim() && (
                <p className="font-inter text-slate mt-4 leading-relaxed line-clamp-3">
                  {featuredPost.excerpt.trim()}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 mt-5 font-inter text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-gold" />
                  {featuredPost.author}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-gold" />
                  {formatPostDate(featuredPost.published_at)}
                </span>
              </div>

              <div className="mt-7">
                <Link
                  href={`/blog/${featuredPost.slug}`}
                  className="btn-navy text-sm"
                >
                  Read Article
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* Articles Grid */}
        {visiblePosts.length === 0 ? (
          featuredPost ? null : (
            <div className="bg-card rounded-2xl border border-border shadow-elegant p-10 text-center">
              <h2 className="font-playfair text-2xl font-bold text-primary">
                No matching articles
              </h2>
              <p className="font-inter text-sm text-slate mt-2">
                No published articles matched your search or category filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 btn-navy text-sm"
              >
                Show All Articles
              </button>
            </div>
          )
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {visiblePosts.map((post) => (
                <article
                  key={post.id}
                  className="group card-premium bg-card rounded-2xl border border-border shadow-elegant flex flex-col"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="relative aspect-[16/10] w-full bg-muted overflow-hidden block"
                  >
                    <BlogCoverImage
                      src={post.cover_url}
                      alt={post.cover_alt || post.title}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="p-6 flex-1 flex flex-col">
                    {post.category?.trim() && (
                      <div className="mb-3">
                        <span className="inline-block rounded-full bg-gold/12 px-3 py-1 font-inter text-xs font-semibold text-primary">
                          {post.category.trim()}
                        </span>
                      </div>
                    )}

                    <h3 className="font-playfair text-xl font-bold text-primary leading-snug">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-gold transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h3>

                    {post.excerpt?.trim() && (
                      <p className="font-inter text-sm text-slate mt-3 leading-relaxed line-clamp-3">
                        {post.excerpt.trim()}
                      </p>
                    )}

                    <div className="mt-auto pt-5 border-t border-border/70 flex items-center justify-between gap-3 font-inter text-xs text-muted-foreground">
                      <span className="truncate">{post.author}</span>
                      <span className="shrink-0">
                        {formatPostDate(post.published_at)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {hasMore && (
              <div className="text-center pt-2 space-y-3">
                <p className="font-inter text-xs text-muted-foreground">
                  Showing {visiblePosts.length} of {filteredPosts.length}{" "}
                  articles
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="btn-outline-gold text-sm"
                >
                  Load More Articles
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
