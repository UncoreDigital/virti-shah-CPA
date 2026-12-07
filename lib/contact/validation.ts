import type { EnquiryStatus } from "@/lib/supabase/types";

export const CONTACT_FIELD_LIMITS = {
  name: 120,
  email: 160,
  firm: 160,
  service: 80,
  message: 4000,
  honeypot: 200,
} as const;

export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  "new",
  "contacted",
  "resolved",
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export interface ValidatedContactData {
  name: string;
  email: string;
  firm: string | null;
  service: string | null;
  message: string;
}

export type ContactValidationResult =
  | { kind: "spam" }
  | { kind: "invalid"; error: string }
  | { kind: "valid"; data: ValidatedContactData };

export function validateContactSubmission(body: {
  name?: unknown;
  email?: unknown;
  firm?: unknown;
  service?: unknown;
  message?: unknown;
  company_website?: unknown;
}): ContactValidationResult {
  if (clean(body.company_website, CONTACT_FIELD_LIMITS.honeypot)) {
    return { kind: "spam" };
  }

  const name = clean(body.name, CONTACT_FIELD_LIMITS.name);
  const email = clean(body.email, CONTACT_FIELD_LIMITS.email);
  const firmRaw = clean(body.firm, CONTACT_FIELD_LIMITS.firm);
  const serviceRaw = clean(body.service, CONTACT_FIELD_LIMITS.service);
  const message = clean(body.message, CONTACT_FIELD_LIMITS.message);

  if (!name || !email || !message) {
    return {
      kind: "invalid",
      error: "Name, email and message are required.",
    };
  }

  if (!EMAIL_PATTERN.test(email)) {
    return {
      kind: "invalid",
      error: "Please enter a valid email address.",
    };
  }

  return {
    kind: "valid",
    data: {
      name,
      email,
      firm: firmRaw || null,
      service: serviceRaw || null,
      message,
    },
  };
}

export function isValidEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    ENQUIRY_STATUSES.includes(value as EnquiryStatus)
  );
}
