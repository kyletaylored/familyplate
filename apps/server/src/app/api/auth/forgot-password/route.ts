import { headers } from "next/headers";
import { type NextRequest } from "next/server";
import { ForgotPasswordRequestSchema } from "@familyplate/shared";
import { findUserByLoginIdentifier } from "@/lib/auth/user-lookup";
import { createPasswordResetToken } from "@/lib/auth/password-reset";
import { isSmtpConfigured } from "@/lib/email/smtp-settings";
import { sendEmail, buildPasswordResetEmail } from "@/lib/email/mailer";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = ForgotPasswordRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  // Always return the same 200, whether or not the identifier matched an
  // account, whether or not that account has an email, and whether or not
  // SMTP is configured — never let this endpoint reveal account existence.
  const user = await findUserByLoginIdentifier(parsed.data.identifier);
  if (user?.email && (await isSmtpConfigured())) {
    const requestHeaders = await headers();
    const host = requestHeaders.get("host") ?? "localhost";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const resetUrl = `${protocol}://${host}/reset-password?token=${await createPasswordResetToken(user.id)}`;
    const householdName = (await getSetting(SETTING_KEYS.HOUSEHOLD_NAME)) ?? "FamilyPlate";
    const { subject, html, text } = buildPasswordResetEmail(householdName, resetUrl);

    try {
      await sendEmail({ to: user.email, subject, html, text });
    } catch {
      // Best-effort — a mail-send failure still returns the same generic
      // response, so it can't be used to distinguish "matched" from "didn't."
    }
  }

  return ok({});
}
