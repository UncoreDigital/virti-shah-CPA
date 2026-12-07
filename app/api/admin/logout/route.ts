import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = createClient();

  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Admin logout error:", error);
    }
  }

  const response = NextResponse.redirect(new URL("/admin/login", request.url), {
    status: 303,
  });

  // Explicitly clear any Supabase auth cookies on the redirect response.
  request.cookies.getAll().forEach((cookie) => {
    if (cookie.name.startsWith("sb-")) {
      response.cookies.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
      });
    }
  });

  response.headers.set("Cache-Control", "no-store");
  return response;
}
