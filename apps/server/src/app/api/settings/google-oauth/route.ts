import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import {
  storeGoogleOAuthCredentials,
  clearGoogleOAuthOverride,
  getGoogleOAuthSource,
} from "@/lib/auth/google-oauth-settings";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const GoogleOAuthRequestSchema = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  return ok({ source: await getGoogleOAuthSource() });
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = GoogleOAuthRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await storeGoogleOAuthCredentials(parsed.data.clientId, parsed.data.clientSecret);
  return ok({ source: "database" });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  await clearGoogleOAuthOverride();
  return ok({ source: await getGoogleOAuthSource() });
}
