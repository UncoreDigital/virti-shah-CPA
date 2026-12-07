import { NextResponse, type NextRequest } from "next/server";
import {
  requireAuthorizedApiAdmin,
  UUID_REGEX,
} from "@/lib/blog/server-helpers";
import { isValidSlug, slugify } from "@/lib/blog/slug";

export async function GET(request: NextRequest) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const rawSlug = request.nextUrl.searchParams.get("slug") ?? "";
  const excludeId = request.nextUrl.searchParams.get("excludeId") ?? "";
  const normalized = slugify(rawSlug);

  if (!normalized || !isValidSlug(normalized)) {
    return NextResponse.json(
      { available: false, valid: false, slug: normalized },
      { status: 200 }
    );
  }

  let query = auth.supabase
    .from("posts")
    .select("id")
    .eq("slug", normalized);

  if (excludeId && UUID_REGEX.test(excludeId)) {
    query = query.neq("id", excludeId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error("Slug check error:", error.message);
    return NextResponse.json(
      { error: "Unable to verify slug availability." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { available: !data, valid: true, slug: normalized },
    { status: 200 }
  );
}
