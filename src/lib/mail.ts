import nodemailer, { type Transporter } from "nodemailer";
import type Mail from "nodemailer/lib/mailer";
import { SITE_NAME } from "./env";

/**
 * Envoi d'e-mails par SMTP (Hostinger : smtp.hostinger.com, port 465 en SSL).
 * Variables : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM (optionnel), MAIL_REPLY_TO (optionnel).
 */
export const mailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export const mailFrom = () => process.env.MAIL_FROM || `${SITE_NAME} <${process.env.SMTP_USER}>`;

let transport: Transporter | null = null;

function getTransport() {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // 465 = SSL direct ; 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

export async function sendMail(opts: { to: string; subject: string; html: string; text: string; attachments?: Mail.Attachment[] }) {
  if (!mailConfigured()) throw new Error("SMTP non configuré (SMTP_HOST, SMTP_USER, SMTP_PASS)");
  await getTransport().sendMail({
    from: mailFrom(),
    to: opts.to,
    replyTo: process.env.MAIL_REPLY_TO || undefined,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    attachments: opts.attachments,
  });
}
