import { type NextRequest } from "next/server";
import { UpdateSettingsSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { settings, SETTING_KEYS } from "@/lib/db/schema";
import { setSetting } from "@/lib/db/settings";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const SENSITIVE_KEYS: string[] = [
  SETTING_KEYS.KIDS_MODE_PIN_HASH,
  SETTING_KEYS.GEMINI_API_KEY_ENC,
  SETTING_KEYS.GEMINI_API_KEY_IV,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_ENC,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_IV,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_ENC,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_IV,
];

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const rows = await db.select().from(settings);
  const result: Record<string, string> = {};
  for (const row of rows) {
    if (SENSITIVE_KEYS.includes(row.key)) continue;
    result[row.key] = row.value ?? "";
  }

  return ok(result);
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  for (const key of Object.keys(parsed.data)) {
    if (SENSITIVE_KEYS.includes(key)) {
      return err(
        ErrorCodes.VALIDATION_ERROR,
        `Cannot set "${key}" via this endpoint`,
        400,
      );
    }
  }

  for (const [key, value] of Object.entries(parsed.data)) {
    await setSetting(key, value);
  }

  const rows = await db.select().from(settings);
  const result: Record<string, string> = {};
  for (const row of rows) {
    if (SENSITIVE_KEYS.includes(row.key)) continue;
    result[row.key] = row.value ?? "";
  }

  return ok(result);
}
