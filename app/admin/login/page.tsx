import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Admin Sign In",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const { user, authorized } = await getVerifiedAdminSession();

  if (user && authorized) {
    redirect("/admin");
  }

  let initialError = "";
  if (searchParams?.error === "unauthorized") {
    initialError =
      "This account does not have administrator access. Please sign in with an authorized account.";
  }

  return <AdminLoginForm initialError={initialError} />;
}
