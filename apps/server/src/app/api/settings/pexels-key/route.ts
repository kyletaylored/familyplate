import { type NextRequest } from "next/server";
import { PexelsKeyRequestSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { storePexelsKey, validatePexelsKey, clearPexelsKey } from "@/lib/images/pexels";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = PexelsKeyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const valid = await validatePexelsKey(parsed.data.apiKey);
  if (!valid) return ok({ valid: false });

  await storePexelsKey(parsed.data.apiKey);
  return ok({ valid: true });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  await clearPexelsKey();
  return ok({});
}
