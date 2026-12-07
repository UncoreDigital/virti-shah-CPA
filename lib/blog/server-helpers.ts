import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/supabase/auth";

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function requireAuthorizedApiAdmin() {
  const session = await getVerifiedAdminSession();

  if (!session.configured || !session.supabase) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      ),
    };
  }

  if (!session.user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!session.authorized) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true as const,
    supabase: session.supabase,
    user: session.user,
  };
}
