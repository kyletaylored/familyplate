import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { autofillPlan } from "@/lib/planner/autofill";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const AutofillRequestSchema = z.object({ overwriteExisting: z.boolean() });

export async function POST(request: NextRequest, props: { params: Promise<{ planId: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = AutofillRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  try {
    const entries = await autofillPlan(params.planId, parsed.data.overwriteExisting);
    return ok(entries);
  } catch {
    return err(ErrorCodes.NOT_FOUND, "Meal plan not found", 404);
  }
}
