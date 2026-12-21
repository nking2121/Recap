import sgMail from "@sendgrid/mail";

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || "noreply@recapems.com";
const APP_URL = process.env.APP_URL || "http://localhost:5000";

function isConfigured(): boolean {
  return !!process.env.SENDGRID_API_KEY;
}

function init() {
  if (isConfigured()) {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
  }
}

init();

export async function sendCohortInvitationEmail(opts: {
  toEmail: string;
  cohortName: string;
  cohortId: string;
  token: string;
  expiresAt: Date;
}): Promise<void> {
  if (!isConfigured()) {
    console.warn(
      `[email] SENDGRID_API_KEY not set — skipping email to ${opts.toEmail}. ` +
      `Add it to .env to enable invitation emails.`
    );
    return;
  }

  const registrationUrl = `${APP_URL}/register?token=${opts.token}&cohort=${opts.cohortId}`;
  const expiryStr = opts.expiresAt.toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">RECAP EMS — You've been invited!</h2>
      <p>You have been invited to join the <strong>${opts.cohortName}</strong> cohort on the RECAP EMS training platform.</p>
      <p>Click the button below to create your account and get started:</p>
      <div style="text-align: center; margin: 32px 0;">
        <a href="${registrationUrl}"
           style="background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
          Accept Invitation &amp; Register
        </a>
      </div>
      <p style="color: #6b7280; font-size: 14px;">This invitation expires on ${expiryStr}.</p>
      <p style="color: #6b7280; font-size: 14px;">If you did not expect this invitation, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="color: #9ca3af; font-size: 12px;">RECAP EMS Training Platform</p>
    </div>
  `;

  await sgMail.send({
    to: opts.toEmail,
    from: FROM_EMAIL,
    subject: `Invitation to join ${opts.cohortName} — RECAP EMS`,
    html,
    text: `You've been invited to join ${opts.cohortName} on RECAP EMS.\n\nRegister here: ${registrationUrl}\n\nThis invitation expires on ${expiryStr}.`,
  });

  console.log(`[email] Invitation sent to ${opts.toEmail} for cohort ${opts.cohortName}`);
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Tells the RECAP team that a program asked to use RECAP. Needs SENDGRID_API_KEY and PROGRAM_REGISTRATION_EMAIL. */
export async function sendProgramRegistrationEmail(details: { institutionName: string; rows: [string, string][] }): Promise<boolean> {
  const to = process.env.PROGRAM_REGISTRATION_EMAIL;
  if (!isConfigured() || !to) {
    console.warn("[email] SENDGRID_API_KEY or PROGRAM_REGISTRATION_EMAIL not set — program registration saved without an email.");
    return false;
  }
  const rows = details.rows
    .map(([label, value]) => `<tr><td style="padding:4px 12px 4px 0;color:#64748b;vertical-align:top">${escapeHtml(label)}</td><td style="padding:4px 0">${escapeHtml(value || "—").replace(/\n/g, "<br>")}</td></tr>`)
    .join("");
  await sgMail.send({
    to,
    from: FROM_EMAIL,
    subject: `New RECAP program registration: ${details.institutionName}`,
    html: `<div style="font-family: Arial, sans-serif; max-width: 640px;"><h2 style="color:#2563eb">New program registration</h2><table style="font-size:14px">${rows}</table></div>`,
  });
  return true;
}
