import { type NextRequest } from "next/server";
import { ActiveAiProviderRequestSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { SETTING_KEYS } from "@/lib/db/schema";
import { setSetting } from "@/lib/db/settings";
import { getActiveProvider } from "@/lib/ai/activeProvider";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const provider = await getActiveProvider();
  return ok({ provider });
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = ActiveAiProviderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await setSetting(SETTING_KEYS.AI_ACTIVE_PROVIDER, parsed.data.provider);
  return ok({ provider: parsed.data.provider });
}
