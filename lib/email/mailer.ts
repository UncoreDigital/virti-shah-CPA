import nodemailer, { type Transporter } from "nodemailer";
import {
  buildOwnerEnquiryEmail,
  buildVisitorAcknowledgementEmail,
  type EnquiryEmailPayload,
} from "./templates";

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  to: string;
}

function resolveSmtpConfig():
  | { ok: true; config: SmtpConfig }
  | { ok: false; error: string } {
  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim();
  const secureRaw = process.env.SMTP_SECURE?.trim().toLowerCase();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  const to = process.env.CONTACT_TO_EMAIL?.trim();

  if (!host || !user || !pass || !from || !to) {
    return {
      ok: false,
      error: "SMTP environment configuration is incomplete.",
    };
  }

  const parsedPort = portRaw ? Number.parseInt(portRaw, 10) : 587;
  if (!Number.isFinite(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    return {
      ok: false,
      error: "SMTP_PORT is not a valid port number.",
    };
  }

  const secure =
    secureRaw === "true"
      ? true
      : secureRaw === "false"
        ? false
        : parsedPort === 465;

  return {
    ok: true,
    config: {
      host,
      port: parsedPort,
      secure,
      user,
      pass,
      from,
      to,
    },
  };
}

export function isSmtpConfigured(): boolean {
  return resolveSmtpConfig().ok;
}

function createSmtpTransporter(config: SmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

export async function sendContactEnquiryEmails(
  enquiry: EnquiryEmailPayload
): Promise<{ ok: true } | { ok: false; error: string }> {
  const resolved = resolveSmtpConfig();
  if (!resolved.ok) {
    console.error("Contact mailer configuration error:", resolved.error);
    return { ok: false, error: resolved.error };
  }

  const { config } = resolved;
  const transporter = createSmtpTransporter(config);

  try {
    await transporter.verify();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    console.error("SMTP connection verification failed:", message);
    return { ok: false, error: "SMTP connection verification failed." };
  }

  const ownerMail = buildOwnerEnquiryEmail(enquiry);
  const visitorMail = buildVisitorAcknowledgementEmail(enquiry);
  const ccEmail = process.env.CONTACT_CC_EMAIL?.trim();

  try {
    await transporter.sendMail({
      from: config.from,
      to: config.to,
      cc: ccEmail ? [ccEmail] : undefined,
      replyTo: enquiry.email,
      subject: ownerMail.subject,
      html: ownerMail.html,
      text: ownerMail.text,
    });

    await transporter.sendMail({
      from: config.from,
      to: enquiry.email,
      subject: visitorMail.subject,
      html: visitorMail.html,
      text: visitorMail.text,
    });

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown send error";
    console.error("Failed to deliver contact enquiry emails:", message);
    return { ok: false, error: "Failed to deliver email notifications." };
  }
}
