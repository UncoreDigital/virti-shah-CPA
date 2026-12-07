import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  return <AdminShell userEmail={user.email}>{children}</AdminShell>;
}
