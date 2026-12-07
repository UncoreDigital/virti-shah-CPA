import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  User,
} from "lucide-react";
import BlogCoverImage from "@/components/blog/BlogCoverImage";
import CTA from "@/components/sections/CTA";
import {
  estimateReadingTimeMinutes,
  getAdjacentPublishedPosts,
  getPublishedPostBySlug,
  getRelatedPublishedPosts,
} from "@/lib/blog/public";
import { sanitizePostHtml } from "@/lib/blog/sanitize";
import { formatPostDate } from "@/lib/blog/validation";
import { site } from "@/lib/site";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const { post } = await getPublishedPostBySlug(params.slug);

  if (!post) {
    return {
      title: "Article Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const siteUrl = getSiteUrl();
  const title = post.meta_title?.trim() || post.title;
  const description =
    post.meta_description?.trim() ||
    post.excerpt?.trim() ||
    "Insights and practical guidance from Virti Shah CPA.";
  const canonicalUrl = `${siteUrl}/blog/${post.slug}`;
  const ogImageUrl = post.cover_url || `${siteUrl}${site.logo}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonicalUrl,
      siteName: site.name,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      authors: [post.author],
      section: post.category?.trim() || undefined,
      images: [
        {
          url: ogImageUrl,
          alt: post.cover_alt || post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const { post } = await getPublishedPostBySlug(params.slug);

  if (!post) {
    notFound();
  }

  const [relatedPosts, adjacent] = await Promise.all([
    getRelatedPublishedPosts(post.id, post.category, 3),
    getAdjacentPublishedPosts(post.published_at, post.id),
  ]);

  const safeContent = sanitizePostHtml(post.content);
  const readingMinutes = estimateReadingTimeMinutes(safeContent);
  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/blog/${post.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.meta_title?.trim() || post.title,
    description:
      post.meta_description?.trim() ||
      post.excerpt?.trim() ||
      "Insights from Virti Shah CPA.",
    image: post.cover_url ? [post.cover_url] : undefined,
    datePublished: post.published_at ?? post.updated_at,
    dateModified: post.updated_at,
    author: {
      "@type": "Person",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: site.name,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}${site.logo}`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Article Header Band */}
      <section className="relative bg-gradient-navy pt-36 sm:pt-44 pb-14 sm:pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid opacity-[0.15]" />
        <div className="container-wide relative z-10">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-inter text-primary-foreground/80 mb-5">
              <Link href="/" className="hover:text-gold transition-colors">
                Home
              </Link>
              <ChevronRight className="w-4 h-4" />
              <Link href="/blog" className="hover:text-gold transition-colors">
                Blog
              </Link>
              {post.category?.trim() && (
                <>
                  <ChevronRight className="w-4 h-4" />
                  <span className="text-gold-light">{post.category.trim()}</span>
                </>
              )}
            </div>

            {post.category?.trim() && (
              <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-inter text-xs font-semibold uppercase tracking-widest text-gold-light mb-4">
                {post.category.trim()}
              </span>
            )}

            <h1 className="font-playfair text-3xl sm:text-4xl lg:text-5xl font-bold text-primary-foreground leading-tight">
              {post.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-inter text-xs sm:text-sm text-primary-foreground/85">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-gold" />
                {post.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gold" />
                {formatPostDate(post.published_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gold" />
                {readingMinutes} min read
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Article Body */}
      <article className="py-12 sm:py-16">
        <div className="container-wide">
          <div className="max-w-4xl mx-auto space-y-8">
            <div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary hover:text-gold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Blog
              </Link>
            </div>

            {post.cover_url && (
              <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-border shadow-elegant bg-muted">
                <BlogCoverImage
                  src={post.cover_url}
                  alt={post.cover_alt || post.title}
                  sizes="(max-width: 1024px) 100vw, 896px"
                  priority
                />
              </div>
            )}

            <div className="max-w-3xl mx-auto space-y-6 pt-2">
              {post.excerpt?.trim() && (
                <p className="font-inter text-lg text-slate leading-relaxed border-l-4 border-gold pl-5">
                  {post.excerpt.trim()}
                </p>
              )}

              {safeContent ? (
                <div
                  className="blog-prose"
                  dangerouslySetInnerHTML={{ __html: safeContent }}
                />
              ) : null}
            </div>

            {/* Previous / Next Navigation */}
            {(adjacent.previous || adjacent.next) && (
              <nav
                aria-label="Article navigation"
                className="max-w-3xl mx-auto pt-8 mt-10 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {adjacent.previous ? (
                  <Link
                    href={`/blog/${adjacent.previous.slug}`}
                    className="group rounded-2xl border border-border bg-card p-5 hover:border-gold transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Previous Article
                    </span>
                    <p className="font-playfair text-base font-bold text-primary group-hover:text-gold transition-colors mt-1.5 line-clamp-2">
                      {adjacent.previous.title}
                    </p>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {adjacent.next && (
                  <Link
                    href={`/blog/${adjacent.next.slug}`}
                    className="group rounded-2xl border border-border bg-card p-5 text-left sm:text-right hover:border-gold transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Next Article
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <p className="font-playfair text-base font-bold text-primary group-hover:text-gold transition-colors mt-1.5 line-clamp-2">
                      {adjacent.next.title}
                    </p>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </article>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-articles-heading"
          className="py-14 sm:py-16 bg-muted/50 border-t border-border"
        >
          <div className="container-wide space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-inter text-xs font-semibold uppercase tracking-widest text-gold mb-2">
                  Continue Reading
                </p>
                <h2
                  id="related-articles-heading"
                  className="font-playfair text-2xl sm:text-3xl font-bold text-primary"
                >
                  Related Articles
                </h2>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary hover:text-gold transition-colors"
              >
                <span>All Articles</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {relatedPosts.map((related) => (
                <article
                  key={related.id}
                  className="group card-premium bg-card rounded-2xl border border-border shadow-elegant flex flex-col"
                >
                  <Link
                    href={`/blog/${related.slug}`}
                    className="relative aspect-[16/10] w-full bg-muted overflow-hidden block"
                  >
                    <BlogCoverImage
                      src={related.cover_url}
                      alt={related.cover_alt || related.title}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="p-6 flex-1 flex flex-col">
                    {related.category?.trim() && (
                      <div className="mb-2.5">
                        <span className="inline-block rounded-full bg-gold/12 px-3 py-0.5 font-inter text-xs font-semibold text-primary">
                          {related.category.trim()}
                        </span>
                      </div>
                    )}
                    <h3 className="font-playfair text-lg font-bold text-primary leading-snug">
                      <Link
                        href={`/blog/${related.slug}`}
                        className="hover:text-gold transition-colors"
                      >
                        {related.title}
                      </Link>
                    </h3>
                    <div className="mt-auto pt-4 flex items-center justify-between gap-2 font-inter text-xs text-muted-foreground">
                      <span className="truncate">{related.author}</span>
                      <span className="shrink-0">
                        {formatPostDate(related.published_at)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <CTA />
    </>
  );
}
