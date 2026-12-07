import { NextResponse, type NextRequest } from "next/server";
import { requireAuthorizedApiAdmin } from "@/lib/blog/server-helpers";
import { isValidEnquiryStatus } from "@/lib/contact/validation";

export async function GET(request: NextRequest) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const statusParam = request.nextUrl.searchParams.get("status")?.trim() ?? "";
  const queryParam = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  let query = auth.supabase
    .from("contact_enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (statusParam && statusParam !== "all") {
    if (!isValidEnquiryStatus(statusParam)) {
      return NextResponse.json(
        { error: "Invalid status filter." },
        { status: 400 }
      );
    }
    query = query.eq("status", statusParam);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Admin enquiries list error:", error.message);
    return NextResponse.json(
      { error: "Unable to load contact enquiries." },
      { status: 500 }
    );
  }

  const enquiries = (data ?? []).filter((item) => {
    if (!queryParam) {
      return true;
    }
    const haystack = [item.name, item.email, item.firm ?? ""]
      .join(" ")
      .toLowerCase();
    return haystack.includes(queryParam);
  });

  return NextResponse.json({ enquiries }, { status: 200 });
}
