import { site } from "@/lib/site";

export interface EnquiryEmailPayload {
  name: string;
  email: string;
  firm: string | null;
  service: string | null;
  message: string;
  submittedAt: string;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char] ?? char;
  });
}

function formatSubmittedTimestamp(isoString: string): string {
  const date = new Date(isoString);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return `${safeDate.toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "UTC",
  })} (UTC)`;
}

export function buildOwnerEnquiryEmail(enquiry: EnquiryEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const received = formatSubmittedTimestamp(enquiry.submittedAt);
  const firmText = enquiry.firm || "Not provided";
  const serviceText = enquiry.service || "Not provided";

  const rows = [
    { label: "Name", value: escapeHtml(enquiry.name) },
    {
      label: "Email",
      value: `<a href="mailto:${escapeHtml(enquiry.email)}" style="color:#1C4E6D;text-decoration:none">${escapeHtml(enquiry.email)}</a>`,
    },
    { label: "Firm / Company", value: escapeHtml(firmText) },
    { label: "Service of Interest", value: escapeHtml(serviceText) },
  ]
    .map(
      ({ label, value }) => `
              <tr>
                <td style="padding:12px 0;border-bottom:1px solid #e6eef1;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;letter-spacing:.4px;text-transform:uppercase;color:#5a7784;width:155px;vertical-align:top">${label}</td>
                <td style="padding:12px 0;border-bottom:1px solid #e6eef1;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1b3241;vertical-align:top">${value}</td>
              </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
</head>
<body style="margin:0;padding:0;background-color:#f1f6f8">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f6f8">
    <tr>
      <td align="center" style="padding:32px 16px">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(27,50,65,.08)">
          <tr>
            <td style="background-color:#1C4E6D;background-image:linear-gradient(135deg,#1C4E6D 0%,#3D8B95 100%);padding:28px 32px">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#bfe3e8">${escapeHtml(site.name)}</p>
              <h1 style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:bold;color:#ffffff">New Website Enquiry</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 8px">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#3d5560">You have received a new contact enquiry from the ${escapeHtml(site.name)} website. Reply directly to this email to respond to <strong>${escapeHtml(enquiry.name)}</strong>.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 4px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${rows}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 4px">
              <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;letter-spacing:.4px;text-transform:uppercase;color:#5a7784">Message</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:16px 18px;background-color:#f1f6f8;border-left:3px solid #3D8B95;border-radius:6px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#1b3241;white-space:pre-wrap">${escapeHtml(enquiry.message)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 28px">
              <hr style="border:none;border-top:1px solid #e6eef1;margin:0 0 16px">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#8aa0aa">Received ${escapeHtml(received)}<br>Sent automatically from the ${escapeHtml(site.name)} website.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `NEW WEBSITE ENQUIRY | ${site.name}

Name: ${enquiry.name}
Email: ${enquiry.email}
Firm / Company: ${firmText}
Service of Interest: ${serviceText}

Message:
${enquiry.message}

-----
Received ${received}
Reply directly to this email to respond to ${enquiry.name}.`;

  return {
    subject: `New enquiry from ${enquiry.name}${enquiry.firm ? ` (${enquiry.firm})` : ""}`,
    html,
    text,
  };
}

export function buildVisitorAcknowledgementEmail(
  enquiry: EnquiryEmailPayload
): {
  subject: string;
  html: string;
  text: string;
} {
  const safeName = escapeHtml(enquiry.name);
  const serviceDisplay = enquiry.service || "General Enquiry";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
</head>
<body style="margin:0;padding:0;background-color:#f1f6f8">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f6f8">
    <tr>
      <td align="center" style="padding:32px 16px">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(27,50,65,.08)">
          <tr>
            <td style="background-color:#1C4E6D;background-image:linear-gradient(135deg,#1C4E6D 0%,#3D8B95 100%);padding:28px 32px">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#bfe3e8">${escapeHtml(site.name)}</p>
              <h1 style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:bold;color:#ffffff">Thank You for Contacting Us</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px">
              <p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#1b3241">Dear ${safeName},</p>
              <p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#3d5560">Thank you for reaching out to <strong>${escapeHtml(site.name)}</strong>. This message confirms that we have received your enquiry and our team is reviewing the details you shared.</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#f1f6f8;border-left:3px solid #3D8B95;border-radius:6px">
                <tr>
                  <td style="padding:16px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1b3241">
                    <p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:.4px;text-transform:uppercase;color:#5a7784">Enquiry Summary</p>
                    <p style="margin:0 0 6px"><strong>Topic:</strong> ${escapeHtml(serviceDisplay)}</p>
                    ${enquiry.firm ? `<p style="margin:0 0 6px"><strong>Firm / Company:</strong> ${escapeHtml(enquiry.firm)}</p>` : ""}
                    <p style="margin:8px 0 0;white-space:pre-wrap;color:#3d5560">${escapeHtml(enquiry.message)}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 20px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#3d5560">If you have any additional context to share in the meantime, you may reach us at <a href="mailto:${escapeHtml(site.email)}" style="color:#1C4E6D;text-decoration:underline">${escapeHtml(site.email)}</a> or ${escapeHtml(site.phone)}.</p>
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#1b3241">Warm regards,<br><strong>${escapeHtml(site.name)}</strong></p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 24px">
              <hr style="border:none;border-top:1px solid #e6eef1;margin:0 0 14px">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#8aa0aa">${escapeHtml(site.name)} · ${escapeHtml(site.email)} · ${escapeHtml(site.phone)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Dear ${enquiry.name},

Thank you for contacting ${site.name}. This email confirms that we have received your enquiry and our team is reviewing your message.

Enquiry Summary:
Topic: ${serviceDisplay}
${enquiry.firm ? `Firm / Company: ${enquiry.firm}\n` : ""}Message:
${enquiry.message}

If you need to share additional details, you can reach us at ${site.email} or ${site.phone}.

Warm regards,
${site.name}`;

  return {
    subject: `We received your enquiry | ${site.name}`,
    html,
    text,
  };
}
