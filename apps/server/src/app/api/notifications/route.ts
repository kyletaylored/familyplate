import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { familyMembers, notifications } from "@/lib/db/schema";
import { synthesizeDueSoonNotifications } from "@/lib/notifications/synthesizeDueSoon";
import { ok } from "@/lib/api/response";

// Merges persisted notifications (chore_completed, reward_redeemed, ...)
// with ephemeral, never-stored "due soon" ones computed fresh on every
// request (see synthesizeDueSoonNotifications) — the client can't tell the
// two apart except that marking a synthesized one read is a no-op (there's
// no row to update).
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });
  if (!member) return ok([]);

  const persisted = await db.query.notifications.findMany({
    where: eq(notifications.memberId, member.id),
    orderBy: (n, { desc }) => desc(n.createdAt),
    limit: 50,
  });
  const synthesized = await synthesizeDueSoonNotifications(member.id);

  const merged = [...synthesized, ...persisted].sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
  );
  return ok(merged);
}
