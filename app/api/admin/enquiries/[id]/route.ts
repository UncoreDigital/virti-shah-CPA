import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  requireAuthorizedApiAdmin,
  UUID_REGEX,
} from "@/lib/blog/server-helpers";
import { isValidEnquiryStatus } from "@/lib/contact/validation";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  const { data, error } = await auth.supabase
    .from("contact_enquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Fetch enquiry error:", error.message);
    return NextResponse.json(
      { error: "Unable to load enquiry details." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ enquiry: data }, { status: 200 });
}

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!isValidEnquiryStatus(body.status)) {
    return NextResponse.json(
      { error: "Invalid enquiry status. Expected new, contacted, or resolved." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await auth.supabase
    .from("contact_enquiries")
    .update({ status: body.status })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("Update enquiry status error:", error.message);
    return NextResponse.json(
      { error: "Failed to update enquiry status." },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return NextResponse.json({ enquiry: updated }, { status: 200 });
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  const { data: deleted, error } = await auth.supabase
    .from("contact_enquiries")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Delete enquiry error:", error.message);
    return NextResponse.json(
      { error: "Failed to delete enquiry." },
      { status: 500 }
    );
  }

  if (!deleted) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return NextResponse.json({ ok: true, id: deleted.id }, { status: 200 });
}
