import type { NextRequest } from "next/server";
import { middleware as supabaseMiddleware } from "@/lib/supabase/middleware";

export function middleware(request: NextRequest) {
  return supabaseMiddleware(request);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
