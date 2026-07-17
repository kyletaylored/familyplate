import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users, familyMembers, dashboardLayouts, dashboardLayoutWidgets } from "@/lib/db/schema";
import { seedDashboardWidgetDefinitions, DEFAULT_DASHBOARD_WIDGET_IDS } from "@/lib/db/seed-catalog";
import { provisionDefaultLayouts } from "./provisionDefaultLayout";

async function createLoginLinkedMember(name: string) {
  const userId = randomUUID();
  await db.insert(users).values({
    id: userId,
    name,
    username: `${name.toLowerCase().replace(/\s+/g, "-")}-${randomUUID().slice(0, 6)}`,
    passwordHash: "not-a-real-hash",
  });
  const memberId = randomUUID();
  await db.insert(familyMembers).values({ id: memberId, name, isKid: 0, userId });
  return memberId;
}

describe("provisionDefaultLayouts", () => {
  it("creates a default layout with all 4 widgets in order for a login-linked member", async () => {
    await seedDashboardWidgetDefinitions();
    const memberId = await createLoginLinkedMember(`Member ${randomUUID().slice(0, 8)}`);

    await provisionDefaultLayouts();

    const layout = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.memberId, memberId) });
    expect(layout).toBeDefined();
    expect(layout?.name).toBe("default");

    const widgets = await db.query.dashboardLayoutWidgets.findMany({
      where: eq(dashboardLayoutWidgets.layoutId, layout!.id),
      orderBy: (w, { asc }) => asc(w.sortOrder),
    });
    expect(widgets.map((w) => w.widgetDefinitionId)).toEqual([...DEFAULT_DASHBOARD_WIDGET_IDS]);
  });

  it("does not create a second layout for a member who already has one", async () => {
    await seedDashboardWidgetDefinitions();
    const memberId = await createLoginLinkedMember(`Member ${randomUUID().slice(0, 8)}`);

    await provisionDefaultLayouts();
    await provisionDefaultLayouts();

    const layouts = await db.query.dashboardLayouts.findMany({ where: eq(dashboardLayouts.memberId, memberId) });
    expect(layouts).toHaveLength(1);
  });

  it("skips family members with no linked login", async () => {
    const memberId = randomUUID();
    await db.insert(familyMembers).values({ id: memberId, name: "Kid", isKid: 1, userId: null });

    await provisionDefaultLayouts();

    const layout = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.memberId, memberId) });
    expect(layout).toBeUndefined();
  });
});
