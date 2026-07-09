import { type NextRequest } from "next/server";
import { SmtpSettingsRequestSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { storeSmtpSettings, clearSmtpSettings, isSmtpConfigured } from "@/lib/email/smtp-settings";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  return ok({ configured: await isSmtpConfigured() });
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = SmtpSettingsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await storeSmtpSettings(parsed.data);
  return ok({ configured: true });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  await clearSmtpSettings();
  return ok({ configured: false });
}
