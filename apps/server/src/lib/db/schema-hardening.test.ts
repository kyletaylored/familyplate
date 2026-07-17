import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  ingredientCatalog,
  chores,
  calendarEvents,
  calendarViewPreferences,
  familyMembers,
  dashboardWidgetDefinitions,
  dashboardLayouts,
  dashboardLayoutWidgets,
  notifications,
  uiPreferences,
} from "@/lib/db/schema";
import { createCatalogItem, createRecipe, addIngredient, createFamilyMember } from "@/test/fixtures";

describe("ingredients.catalogId onDelete restrict", () => {
  it("blocks deleting a catalog item still referenced by an ingredient", async () => {
    const catalogId = await createCatalogItem(`Flour ${randomUUID().slice(0, 8)}`);
    const recipeId = await createRecipe();
    await addIngredient(recipeId, catalogId, "2 cups");

    await expect(db.delete(ingredientCatalog).where(eq(ingredientCatalog.id, catalogId))).rejects.toThrow();
  });

  it("allows deleting a catalog item with no referencing ingredient", async () => {
    const catalogId = await createCatalogItem(`Unused Spice ${randomUUID().slice(0, 8)}`);

    await expect(
      db.delete(ingredientCatalog).where(eq(ingredientCatalog.id, catalogId)),
    ).resolves.not.toThrow();
  });
});

describe("chores reward-value CHECK constraint", () => {
  it("rejects a chore with both pointsValue and currencyValueCents null", async () => {
    await expect(
      db.insert(chores).values({
        id: randomUUID(),
        name: "Invalid chore",
        pointsValue: null,
        currencyValueCents: null,
      }),
    ).rejects.toThrow();
  });

  it("allows a chore with only pointsValue set", async () => {
    await expect(
      db.insert(chores).values({
        id: randomUUID(),
        name: "Points-only chore",
        pointsValue: 10,
        currencyValueCents: null,
      }),
    ).resolves.not.toThrow();
  });

  it("allows a chore with only currencyValueCents set", async () => {
    await expect(
      db.insert(chores).values({
        id: randomUUID(),
        name: "Currency-only chore",
        pointsValue: null,
        currencyValueCents: 50,
      }),
    ).resolves.not.toThrow();
  });
});

describe("calendar_events.assignedMemberId onDelete set null", () => {
  it("nulls assignedMemberId when the referenced family member is deleted", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    const eventId = randomUUID();
    await db.insert(calendarEvents).values({
      id: eventId,
      title: "School play",
      startAt: "2026-01-01T18:00:00",
      endAt: "2026-01-01T19:00:00",
      assignedMemberId: memberId,
    });

    await db.delete(familyMembers).where(eq(familyMembers.id, memberId));

    const event = await db.query.calendarEvents.findFirst({ where: eq(calendarEvents.id, eventId) });
    expect(event?.assignedMemberId).toBeNull();
  });
});

describe("calendar_view_preferences.memberId onDelete cascade", () => {
  it("deletes the preference row when the referenced family member is deleted", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    const preferenceId = randomUUID();
    await db.insert(calendarViewPreferences).values({ id: preferenceId, memberId, defaultView: "month" });

    await db.delete(familyMembers).where(eq(familyMembers.id, memberId));

    const preference = await db.query.calendarViewPreferences.findFirst({
      where: eq(calendarViewPreferences.id, preferenceId),
    });
    expect(preference).toBeUndefined();
  });
});

describe("dashboard_layouts cascade chain", () => {
  it("deletes a layout and its widget rows when the referenced family member is deleted", async () => {
    const widgetDefId = `test_widget_${randomUUID().slice(0, 8)}`;
    await db.insert(dashboardWidgetDefinitions).values({ id: widgetDefId, label: "Test Widget" });

    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    const layoutId = randomUUID();
    await db.insert(dashboardLayouts).values({ id: layoutId, memberId, name: "default" });
    const layoutWidgetId = randomUUID();
    await db.insert(dashboardLayoutWidgets).values({
      id: layoutWidgetId,
      layoutId,
      widgetDefinitionId: widgetDefId,
      sortOrder: 0,
    });

    await db.delete(familyMembers).where(eq(familyMembers.id, memberId));

    const layout = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.id, layoutId) });
    const layoutWidget = await db.query.dashboardLayoutWidgets.findFirst({
      where: eq(dashboardLayoutWidgets.id, layoutWidgetId),
    });
    expect(layout).toBeUndefined();
    expect(layoutWidget).toBeUndefined();
  });
});

describe("notifications.memberId onDelete cascade", () => {
  it("deletes a notification when the referenced family member is deleted", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    const notificationId = randomUUID();
    await db.insert(notifications).values({
      id: notificationId,
      memberId,
      type: "chore_completed",
      title: "Test notification",
    });

    await db.delete(familyMembers).where(eq(familyMembers.id, memberId));

    const notification = await db.query.notifications.findFirst({
      where: eq(notifications.id, notificationId),
    });
    expect(notification).toBeUndefined();
  });
});

describe("ui_preferences.memberId onDelete cascade", () => {
  it("deletes the preference row when the referenced family member is deleted", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    await db.insert(uiPreferences).values({ memberId, navOrientation: "horizontal" });

    await db.delete(familyMembers).where(eq(familyMembers.id, memberId));

    const pref = await db.query.uiPreferences.findFirst({ where: eq(uiPreferences.memberId, memberId) });
    expect(pref).toBeUndefined();
  });
});
