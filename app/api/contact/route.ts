import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { validateContactSubmission } from "@/lib/contact/validation";
import { sendContactEnquiryEmails } from "@/lib/email/mailer";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { createStaticClient } from "@/lib/supabase/server";

// Runs on the Node.js runtime (not edge), required for Nodemailer SMTP.
export const runtime = "nodejs";

type Payload = {
  name?: unknown;
  email?: unknown;
  firm?: unknown;
  service?: unknown;
  message?: unknown;
  company_website?: unknown;
};

const RECENT_SUBMISSION_TTL_MS = 5_000;
const recentSubmissions = new Map<string, number>();

function isDuplicateRecentSubmission(email: string, message: string): boolean {
  const now = Date.now();
  recentSubmissions.forEach((timestamp, key) => {
    if (now - timestamp > RECENT_SUBMISSION_TTL_MS) {
      recentSubmissions.delete(key);
    }
  });

  const key = `${email.toLowerCase()}|${message}`;
  const lastSeen = recentSubmissions.get(key);
  if (lastSeen && now - lastSeen <= RECENT_SUBMISSION_TTL_MS) {
    return true;
  }

  recentSubmissions.set(key, now);
  return false;
}

export async function POST(req: Request) {
  let body: Payload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const validation = validateContactSubmission(body);
  if (validation.kind === "spam") {
    // Silently accept spam caught by the honeypot without persisting or emailing.
    return NextResponse.json({ ok: true });
  }

  if (validation.kind === "invalid") {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const { data } = validation;

  if (isDuplicateRecentSubmission(data.email, data.message)) {
    return NextResponse.json(
      {
        error:
          "Your enquiry was just submitted. Please wait a moment before sending again.",
      },
      { status: 429 }
    );
  }

  const supabase = createStaticClient();
  if (!supabase) {
    console.error("Contact form is not configured: missing Supabase settings.");
    return NextResponse.json(
      {
        error:
          "The contact form isn't configured yet. Please email us directly.",
      },
      { status: 503 }
    );
  }

  const enquiryId = randomUUID();
  const submittedAt = new Date().toISOString();

  // Insert first with status 'new' and notification_status 'pending'.
  // Do not chain .select() so anonymous users never require SELECT access.
  const { error: insertError } = await supabase
    .from("contact_enquiries")
    .insert({
      id: enquiryId,
      created_at: submittedAt,
      name: data.name,
      email: data.email,
      firm: data.firm,
      service: data.service,
      message: data.message,
      status: "new",
      notification_status: "pending",
    });

  if (insertError) {
    console.error("Failed to save contact enquiry:", insertError.message);
    return NextResponse.json(
      {
        error:
          "We could not submit your enquiry right now. Please try again or email us directly.",
      },
      { status: 500 }
    );
  }

  // Only after a successful database insert, attempt Nodemailer delivery.
  const emailResult = await sendContactEnquiryEmails({
    ...data,
    submittedAt,
  });

  const nextNotificationStatus = emailResult.ok ? "sent" : "failed";

  try {
    const adminSupabase = createServiceRoleClient();
    if (!adminSupabase) {
      console.error(
        "Missing SUPABASE_SECRET_KEY; unable to update enquiry notification status."
      );
    } else {
      const { error: rpcError } = await adminSupabase.rpc(
        "mark_contact_enquiry_notification",
        {
          p_id: enquiryId,
          p_notification_status: nextNotificationStatus,
        }
      );

      if (rpcError) {
        console.error(
          "Failed to update enquiry notification status:",
          rpcError.message
        );
      }
    }
  } catch (err) {
    console.error("Unexpected error updating notification status:", err);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return NextResponse.json({ ok: true });
}
