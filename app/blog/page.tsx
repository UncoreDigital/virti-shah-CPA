import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import BlogListingClient from "@/components/blog/BlogListingClient";
import PageBanner from "@/components/PageBanner";
import CTA from "@/components/sections/CTA";
import { getPublishedPosts } from "@/lib/blog/public";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;

export function generateMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const title = "Blog & Insights";
  const description =
    "Practical insights on audit assurance, tax preparation, client accounting services, and offshore delivery capacity for U.S. CPA firms.";

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/blog`,
    },
    openGraph: {
      type: "website",
      title: `${title} | Virti Shah CPA`,
      description,
      url: `${siteUrl}/blog`,
      siteName: "Virti Shah CPA",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Virti Shah CPA`,
      description,
    },
  };
}

function BlogListingSkeleton() {
  return (
    <section className="section-padding" aria-busy="true" aria-label="Loading blog articles">
      <div className="container-wide space-y-10 animate-pulse">
        <div className="bg-card rounded-2xl border border-border p-6 h-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="bg-card rounded-2xl border border-border overflow-hidden h-96"
            >
              <div className="h-48 bg-muted" />
              <div className="p-6 space-y-3">
                <div className="h-4 w-24 rounded bg-muted" />
                <div className="h-6 w-full rounded bg-muted" />
                <div className="h-4 w-5/6 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

async function BlogListingContent() {
  const { posts, error } = await getPublishedPosts();

  if (error) {
    return (
      <section className="section-padding">
        <div className="container-wide">
          <div
            role="alert"
            className="max-w-2xl mx-auto bg-card rounded-2xl border border-red-200 p-8 text-center space-y-4"
          >
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
            <h2 className="font-playfair text-2xl font-bold text-primary">
              Unable to load articles right now
            </h2>
            <p className="font-inter text-sm text-slate">
              We encountered a temporary issue retrieving published articles.
              Please refresh the page or return shortly.
            </p>
            <div>
              <Link href="/blog" className="btn-navy text-sm">
                Refresh Page
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return <BlogListingClient posts={posts} />;
}

export default function BlogListingPage() {
  return (
    <>
      <PageBanner
        eyebrow="Insights & Perspectives"
        title={
          <>
            VSCPA <span className="text-gradient-gold-bright">Blog</span>
          </>
        }
        subtitle="Practical guidance on audit quality, tax workflows, client accounting, and scalable offshore capacity for U.S. CPA practices."
        crumbs={[{ name: "Blog", href: "/blog" }]}
      />

      <Suspense fallback={<BlogListingSkeleton />}>
        <BlogListingContent />
      </Suspense>

      <CTA />
    </>
  );
}
