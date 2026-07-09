import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { runFactoryReset } from "@/lib/db/factory-reset";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const FactoryResetRequestSchema = z.object({
  mode: z.enum(["data-only", "full"]),
  confirm: z.literal("RESET"),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "admin");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = FactoryResetRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await runFactoryReset(parsed.data.mode);
  return ok({ mode: parsed.data.mode });
}
