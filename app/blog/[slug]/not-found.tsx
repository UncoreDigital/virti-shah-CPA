import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

export default function BlogArticleNotFound() {
  return (
    <section className="min-h-[70vh] flex items-center justify-center bg-gradient-navy pt-32 pb-20">
      <div className="text-center px-6 max-w-lg mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-5">
          <BookOpen className="w-7 h-7 text-gold-light" />
        </div>
        <h1 className="font-playfair text-3xl sm:text-4xl font-bold text-primary-foreground mb-3">
          Article Not Found
        </h1>
        <p className="font-inter text-primary-foreground/85 mb-8 leading-relaxed">
          This article may have been moved, unpublished, or does not exist.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/blog" className="btn-gold text-sm">
            <ArrowLeft className="w-4 h-4" />
            Browse All Articles
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-white/30 px-6 py-3.5 font-inter text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
