import type { User } from "@supabase/supabase-js";
import { createClient } from "./server";

/**
 * Checks whether an authenticated Supabase user is authorized to access `/admin`.
 *
 * Security model:
 * - Public signup is disabled and initial admin accounts are provisioned manually.
 * - If `ADMIN_EMAILS` (comma-separated, server-only) is configured, only listed
 *   emails or users with `app_metadata.role === "admin"` are permitted.
 * - If a user carries an explicit non-admin `app_metadata.role`, access is denied.
 * - Before adding non-admin Supabase Auth accounts, configure `ADMIN_EMAILS` or
 *   assign `app_metadata.role = "admin"` to admin accounts.
 */
export function isAuthorizedAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) {
    return false;
  }

  const appRole = user.app_metadata?.role;
  if (typeof appRole === "string" && appRole.length > 0 && appRole !== "admin") {
    return false;
  }

  const allowlistRaw = process.env.ADMIN_EMAILS;
  if (allowlistRaw && allowlistRaw.trim().length > 0) {
    const allowedEmails = allowlistRaw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);

    if (allowedEmails.length > 0) {
      return (
        appRole === "admin" ||
        allowedEmails.includes(user.email.trim().toLowerCase())
      );
    }
  }

  return true;
}

/**
 * Restricts post-login redirect targets to internal `/admin` paths to prevent
 * open redirects.
 */
export function getSafeAdminRedirect(
  target: string | null | undefined,
  fallback = "/admin"
): string {
  if (!target || typeof target !== "string") {
    return fallback;
  }

  const trimmed = target.trim();
  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes(":") ||
    trimmed === "/admin/login"
  ) {
    return fallback;
  }

  return trimmed;
}

export async function getVerifiedAdminSession() {
  const supabase = createClient();
  if (!supabase) {
    return {
      configured: false as const,
      supabase: null,
      user: null,
      authorized: false,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      configured: true as const,
      supabase,
      user: null,
      authorized: false,
    };
  }

  return {
    configured: true as const,
    supabase,
    user,
    authorized: isAuthorizedAdmin(user),
  };
}
