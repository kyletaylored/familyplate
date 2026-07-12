import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { CreateChoreCompletionSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { chores, choreCompletions, familyMembers } from "@/lib/db/schema";
import { resolveReward } from "@/lib/chores/resolveReward";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

// Self-service, same tier as meal_ratings/kids_picks — the shared household
// session on the kiosk display is enough, no PIN needed to check off a
// chore. Only spending from the bank (redeem/payout) is PIN-gated.
export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const chore = await db.query.chores.findFirst({ where: eq(chores.id, params.id) });
  if (!chore) return err(ErrorCodes.NOT_FOUND, "Chore not found", 404);
  if (!chore.active) return err(ErrorCodes.VALIDATION_ERROR, "This chore is archived", 400);

  const body = await request.json().catch(() => null);
  const parsed = CreateChoreCompletionSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const member = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.id, parsed.data.memberId),
  });
  if (!member) return err(ErrorCodes.NOT_FOUND, "Family member not found", 404);

  const { rewardType, rewardAmount } = resolveReward(chore, member);

  const completion = {
    id: randomUUID(),
    choreId: params.id,
    completedByMemberId: member.id,
    completedOn: parsed.data.completedOn ?? new Date().toISOString().slice(0, 10),
    rewardType,
    rewardAmount,
  };
  await db.insert(choreCompletions).values(completion);

  return ok(completion, 201);
}
