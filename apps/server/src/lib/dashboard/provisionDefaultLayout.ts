import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { dashboardLayouts, dashboardLayoutWidgets } from "@/lib/db/schema";
import { DEFAULT_DASHBOARD_WIDGET_IDS } from "@/lib/db/seed-catalog";

// Every login-linked family member gets a "default" dashboard layout with
// the starting widget set (DEFAULT_DASHBOARD_WIDGET_IDS) in order —
// idempotent (checked per member), same boot-time backfill pattern as
// backfillAdminFamilyMembers(). Kids/members with no login never get one,
// since they have no session to view a dashboard with. The rest of the
// catalog (see DASHBOARD_WIDGET_DEFINITIONS) is available afterward through
// the dashboard's own "Add widget" picker, not provisioned here.
export async function provisionDefaultLayouts(): Promise<void> {
  const linkedMembers = await db.query.familyMembers.findMany({
    where: (member, { isNotNull }) => isNotNull(member.userId),
  });

  for (const member of linkedMembers) {
    const existing = await db.query.dashboardLayouts.findFirst({
      where: eq(dashboardLayouts.memberId, member.id),
    });
    if (existing) continue;

    const layoutId = randomUUID();
    await db.insert(dashboardLayouts).values({ id: layoutId, memberId: member.id, name: "default" });

    for (const [index, widgetId] of DEFAULT_DASHBOARD_WIDGET_IDS.entries()) {
      await db.insert(dashboardLayoutWidgets).values({
        id: randomUUID(),
        layoutId,
        widgetDefinitionId: widgetId,
        sortOrder: index,
      });
    }
  }
}
