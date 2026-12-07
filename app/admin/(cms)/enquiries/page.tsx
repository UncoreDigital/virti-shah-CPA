import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";
import EnquiriesManager from "@/components/admin/EnquiriesManager";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";
import type { ContactEnquiry } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Contact Enquiries",
};

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const { configured, supabase, user, authorized } =
    await getVerifiedAdminSession();

  if (!configured || !supabase || !user) {
    redirect("/admin/login");
  }

  if (!authorized) {
    redirect("/admin/login?error=unauthorized");
  }

  let enquiries: ContactEnquiry[] = [];
  let hasQueryError = false;
  let isMissingTable = false;

  try {
    const { data, error } = await supabase
      .from("contact_enquiries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      hasQueryError = true;
      isMissingTable =
        error.code === "42P01" ||
        error.message.toLowerCase().includes("contact_enquiries");
      console.error("Admin enquiries query error:", error.message);
    } else {
      enquiries = data ?? [];
    }
  } catch (error) {
    hasQueryError = true;
    console.error("Admin enquiries unexpected error:", error);
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div>
        <p className="font-inter text-xs font-semibold uppercase tracking-widest text-gold mb-1.5">
          Lead Management
        </p>
        <h1 className="font-playfair text-3xl sm:text-4xl font-bold text-primary">
          Contact Enquiries
        </h1>
        <p className="font-inter text-sm text-slate mt-1.5">
          Review website leads, track follow-up status, and retry failed email
          notifications.
        </p>
      </div>

      {hasQueryError ? (
        <div
          role="alert"
          className="bg-card rounded-2xl border border-red-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-inter text-sm font-semibold text-red-900">
                {isMissingTable
                  ? "Contact enquiries table not initialized"
                  : "Unable to load contact enquiries"}
              </h2>
              <p className="font-inter text-sm text-red-800 mt-1">
                {isMissingTable
                  ? "Run the SQL migration in supabase/migrations/001_create_contact_enquiries.sql inside your Supabase SQL Editor, then refresh this page."
                  : "There was a problem querying the contact_enquiries table in Supabase. Please check your connection and RLS policies, then retry."}
              </p>
            </div>
          </div>
          <Link
            href="/admin/enquiries"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-4 py-2 font-inter text-xs font-semibold text-red-800 hover:bg-red-50 transition-colors shrink-0 self-start sm:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Link>
        </div>
      ) : (
        <EnquiriesManager initialEnquiries={enquiries} />
      )}
    </div>
  );
}
