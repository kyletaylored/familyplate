import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { familyMembers, dashboardLayouts } from "@/lib/db/schema";

export async function resolveMemberId(userId: string): Promise<string | null> {
  const member = await db.query.familyMembers.findFirst({ where: eq(familyMembers.userId, userId) });
  return member?.id ?? null;
}

// Ensures the member has a "default" layout row, creating an empty one if
// missing — covers a member added since the last server boot, before
// provisionDefaultLayouts() has had a chance to run for them.
export async function ensureLayoutId(memberId: string): Promise<string> {
  const existing = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.memberId, memberId) });
  if (existing) return existing.id;

  const layoutId = randomUUID();
  await db.insert(dashboardLayouts).values({ id: layoutId, memberId, name: "default" });
  return layoutId;
}
