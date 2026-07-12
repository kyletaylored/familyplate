import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateRewardSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { rewards } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const reward = await db.query.rewards.findFirst({ where: eq(rewards.id, params.id) });
  if (!reward) return err(ErrorCodes.NOT_FOUND, "Reward not found", 404);
  return ok(reward);
}

export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const existing = await db.query.rewards.findFirst({ where: eq(rewards.id, params.id) });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Reward not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdateRewardSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db.update(rewards).set(parsed.data).where(eq(rewards.id, params.id));

  const updated = await db.query.rewards.findFirst({ where: eq(rewards.id, params.id) });
  return ok(updated);
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const existing = await db.query.rewards.findFirst({ where: eq(rewards.id, params.id) });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Reward not found", 404);

  // bank_transactions.reward_id cascades to set null on delete (fresh
  // CREATE TABLE, verified against a test DB) — past redemptions keep their
  // record, they just lose the link to a reward that no longer exists.
  await db.delete(rewards).where(eq(rewards.id, params.id));
  return ok({});
}
