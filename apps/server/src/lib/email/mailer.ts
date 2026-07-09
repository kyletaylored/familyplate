import nodemailer from "nodemailer";
import { retrieveSmtpSettings } from "./smtp-settings";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
  const smtp = await retrieveSmtpSettings();
  if (!smtp) {
    throw new Error("EMAIL_NOT_CONFIGURED: No SMTP settings are stored");
  }

  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.password },
  });

  await transport.sendMail({
    from: smtp.from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}

export function buildPasswordResetEmail(
  householdName: string,
  resetUrl: string,
): { subject: string; html: string; text: string } {
  const subject = `Reset your ${householdName} password`;
  const text = `Someone requested a password reset for your FamilyPlate account (${householdName}).\n\nReset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, you can ignore this email.`;
  const html = `
    <p>Someone requested a password reset for your FamilyPlate account (<strong>${householdName}</strong>).</p>
    <p><a href="${resetUrl}">Reset your password</a></p>
    <p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
  `;
  return { subject, html, text };
}
