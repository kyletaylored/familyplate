import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { notifications } from "@/lib/db/schema";
import { ok } from "@/lib/api/response";

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  // Synthesized "due soon" notifications (see synthesizeDueSoonNotifications)
  // have no backing row — marking one read is a no-op, not an error.
  if (params.id.startsWith("task-due:")) return ok({});

  await db.update(notifications).set({ readAt: new Date().toISOString() }).where(eq(notifications.id, params.id));
  return ok({});
}
