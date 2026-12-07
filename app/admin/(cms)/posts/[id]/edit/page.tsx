import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import PostEditor from "@/components/admin/PostEditor";
import { UUID_REGEX } from "@/lib/blog/server-helpers";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Edit Post",
};

export const dynamic = "force-dynamic";

export default async function EditAdminPostPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { notice?: string };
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

  if (error) {
    return (
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
        <Link
          href="/admin/posts"
          className="inline-flex items-center gap-1.5 font-inter text-xs font-medium text-slate hover:text-primary"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Posts
        </Link>
        <div
          role="alert"
          className="bg-card rounded-2xl border border-red-200 p-6 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h1 className="font-playfair text-xl font-bold text-red-900">
              Unable to load article
            </h1>
            <p className="font-inter text-sm text-red-800 mt-1">
              There was a problem loading this article from Supabase. Please try
              again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    notFound();
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <PostEditor
        mode="edit"
        initialPost={post}
        initialNotice={searchParams?.notice}
      />
    </div>
  );
}
