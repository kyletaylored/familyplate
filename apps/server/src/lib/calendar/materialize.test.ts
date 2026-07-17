import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, mealPlanEntries, calendarEvents } from "@/lib/db/schema";
import { createPlan } from "@/test/fixtures";
import { materializeCalendarEvents, deleteMaterializedCalendarEvents } from "./materialize";

function todayIso(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

describe("deleteMaterializedCalendarEvents", () => {
  it("soft-deletes the calendar_events row materialized for a deleted task", async () => {
    const taskId = randomUUID();
    await db.insert(tasks).values({
      id: taskId,
      title: "Pick up dry cleaning",
      dueAt: `${todayIso(1)}T10:00:00`,
    });

    await materializeCalendarEvents();
    const before = await db.query.calendarEvents.findFirst({
      where: eq(calendarEvents.sourceId, taskId),
    });
    expect(before).toBeDefined();
    expect(before!.deletedAt).toBeNull();

    // Mirrors what the DELETE /api/tasks/[id] route now does.
    await db.delete(tasks).where(eq(tasks.id, taskId));
    await deleteMaterializedCalendarEvents("task", taskId);

    const after = await db.query.calendarEvents.findFirst({
      where: eq(calendarEvents.sourceId, taskId),
    });
    expect(after).toBeDefined();
    expect(after!.deletedAt).not.toBeNull();
  });

  it("soft-deletes the calendar_events row materialized for a deleted meal plan entry", async () => {
    // dayOfWeek is 0=Mon..6=Sun; pick the weekStart/dayOfWeek pair whose
    // projected date is today, so materialization is guaranteed to land it
    // inside the [today, today+windowDays] window regardless of what day
    // this test happens to run on.
    const todayWeekday = (new Date().getUTCDay() + 6) % 7; // convert Sun=0..Sat=6 to Mon=0..Sun=6
    const weekStart = todayIso(-todayWeekday);
    const planId = await createPlan(weekStart);
    const entryId = randomUUID();
    await db.insert(mealPlanEntries).values({
      id: entryId,
      planId,
      dayOfWeek: todayWeekday,
      mealSlot: "dinner",
      entryKind: "freeform",
      freeformLabel: "Eating out",
    });

    await materializeCalendarEvents();
    const before = await db.query.calendarEvents.findFirst({
      where: eq(calendarEvents.sourceId, entryId),
    });
    expect(before).toBeDefined();
    expect(before!.deletedAt).toBeNull();

    // Mirrors what the DELETE meal-plan entry route now does.
    await db.delete(mealPlanEntries).where(eq(mealPlanEntries.id, entryId));
    await deleteMaterializedCalendarEvents("meal_plan_entry", entryId);

    const after = await db.query.calendarEvents.findFirst({
      where: eq(calendarEvents.sourceId, entryId),
    });
    expect(after).toBeDefined();
    expect(after!.deletedAt).not.toBeNull();
  });
});
