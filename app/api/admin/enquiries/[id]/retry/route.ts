import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  requireAuthorizedApiAdmin,
  UUID_REGEX,
} from "@/lib/blog/server-helpers";
import { sendContactEnquiryEmails } from "@/lib/email/mailer";

export const runtime = "nodejs";

export async function POST(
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

  const { data: enquiry, error: fetchError } = await auth.supabase
    .from("contact_enquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    console.error("Fetch enquiry for retry error:", fetchError.message);
    return NextResponse.json(
      { error: "Unable to load enquiry for retry." },
      { status: 500 }
    );
  }

  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  const emailResult = await sendContactEnquiryEmails({
    name: enquiry.name,
    email: enquiry.email,
    firm: enquiry.firm,
    service: enquiry.service,
    message: enquiry.message,
    submittedAt: enquiry.created_at,
  });

  const nextStatus = emailResult.ok ? "sent" : "failed";

  const { data: updated, error: updateError } = await auth.supabase
    .from("contact_enquiries")
    .update({ notification_status: nextStatus })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (updateError) {
    console.error(
      "Update notification status after retry error:",
      updateError.message
    );
    return NextResponse.json(
      { error: "Unable to update notification status." },
      { status: 500 }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  if (!emailResult.ok) {
    return NextResponse.json(
      {
        error:
          "Email delivery failed. Please verify your SMTP configuration and try again.",
        enquiry: updated ?? enquiry,
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, enquiry: updated ?? enquiry },
    { status: 200 }
  );
}
