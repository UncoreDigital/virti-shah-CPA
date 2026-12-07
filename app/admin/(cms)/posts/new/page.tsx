import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Create New Post",
};

export const dynamic = "force-dynamic";

export default async function NewAdminPostPage() {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <PostEditor mode="create" />
    </div>
  );
}
