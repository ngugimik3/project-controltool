import nodemailer from "nodemailer";

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 465),
  secure: true,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

export async function sendMail(to: string, subject: string, html: string) {
  try {
    await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, html });
    return true;
  } catch (e) {
    console.error("mail failed:", e);
    return false;
  }
}

const base = () => process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const welcomeMail = (name: string) =>
  `<p>Hi ${name},</p><p>You've been added to Project Control.</p>
   <p><a href="${base()}/login">Sign in with Zoho</a> using this email address.</p>`;

export const appointedMail = (name: string, project: string, projectId: string) =>
  `<p>Hi ${name},</p><p>You've been appointed to <b>${project}</b>.</p>
   <p><a href="${base()}/projects/${projectId}">Open project</a></p>`;
