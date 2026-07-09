import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { sendEmail } from "@/lib/email/mailer";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;
  const { user } = authResult;

  if (!user.email) {
    return err(ErrorCodes.VALIDATION_ERROR, "Set an email on your profile first", 400);
  }

  const householdName = (await getSetting(SETTING_KEYS.HOUSEHOLD_NAME)) ?? "FamilyPlate";

  try {
    await sendEmail({
      to: user.email,
      subject: `${householdName} — test email`,
      html: `<p>This is a test email from your ${householdName} FamilyPlate instance. SMTP is working.</p>`,
      text: `This is a test email from your ${householdName} FamilyPlate instance. SMTP is working.`,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to send test email";
    return err(ErrorCodes.VALIDATION_ERROR, message.replace(/^EMAIL_NOT_CONFIGURED:\s*/, ""), 400);
  }

  return ok({ sent: true });
}
