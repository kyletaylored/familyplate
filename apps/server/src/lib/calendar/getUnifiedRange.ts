import { and, gte, lte, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { calendarEvents, mealPlans, mealPlanEntries, recipes, tasks } from "@/lib/db/schema";
import { projectChoreOccurrences } from "@/lib/calendar/projectChoreOccurrences";
import { dateOnly, addDays } from "@/lib/calendar/dateRange";
import type { UnifiedCalendarItem, MealEntryKind } from "@home-cms/shared";

export type UnifiedItem = UnifiedCalendarItem;

// Merges calendar_events (standalone), meal_plan_entries (resolved to real
// dates via weekStart + dayOfWeek), tasks (by dueAt), and chores (rendered
// as a computed overlay, never stored in calendar_events — see the schema
// comment on calendarEvents) into one list for a [start, end] date range.
export async function getUnifiedRange(start: string, end: string): Promise<UnifiedItem[]> {
  const items: UnifiedItem[] = [];

  // Standalone events
  const events = await db
    .select()
    .from(calendarEvents)
    .where(and(gte(calendarEvents.startAt, start), lte(calendarEvents.startAt, `${end}T23:59:59`)));
  for (const event of events) {
    if (event.deletedAt) continue;
    if (event.sourceType !== null) continue; // meal/task-linked rows are re-derived below, not read from here
    items.push({
      kind: "event",
      id: event.id,
      title: event.title,
      date: dateOnly(event.startAt),
      allDay: Boolean(event.allDay),
      memberId: event.assignedMemberId,
    });
  }

  // Meals — a mealPlans row's week can partially overlap the range, so
  // widen the weekStart lookup by 6 days on each side before filtering
  // resolved dates down to the exact range.
  const plans = await db
    .select()
    .from(mealPlans)
    .where(and(gte(mealPlans.weekStart, addDays(start, -6)), lte(mealPlans.weekStart, end)));
  if (plans.length) {
    const entries = await db
      .select()
      .from(mealPlanEntries)
      .where(inArray(mealPlanEntries.planId, plans.map((p) => p.id)));
    const recipeIds = entries.map((e) => e.recipeId).filter((id): id is string => id !== null);
    const entryRecipes = recipeIds.length
      ? await db.select().from(recipes).where(inArray(recipes.id, recipeIds))
      : [];
    for (const entry of entries) {
      const plan = plans.find((p) => p.id === entry.planId);
      if (!plan) continue;
      const date = addDays(plan.weekStart, entry.dayOfWeek);
      if (date < start || date > end) continue;
      const recipe = entry.recipeId ? entryRecipes.find((r) => r.id === entry.recipeId) : undefined;
      const title =
        entry.entryKind === "freeform"
          ? (entry.freeformLabel ?? "Meal")
          : entry.entryKind === "leftovers"
            ? "Leftovers"
            : (recipe?.name ?? "Meal");
      items.push({
        kind: "meal",
        id: entry.id,
        title,
        date,
        mealSlot: entry.mealSlot,
        recipeId: entry.recipeId,
        entryKind: entry.entryKind as MealEntryKind,
      });
    }
  }

  // Tasks — only those with a dueAt inside the range; undated tasks aren't
  // part of a date-keyed calendar view.
  const allTasks = await db.select().from(tasks);
  for (const task of allTasks) {
    if (!task.dueAt) continue;
    const date = dateOnly(task.dueAt);
    if (date < start || date > end) continue;
    items.push({
      kind: "task",
      id: task.id,
      title: task.title,
      date,
      completed: task.completedAt !== null,
      memberId: task.assignedMemberId,
    });
  }

  // Chores — projected onto each date in range from each assignment's real
  // recurrence (never stored as calendar_events rows — deliberately
  // excluded from Google sync per the schema comment on calendarEvents).
  const occurrences = await projectChoreOccurrences(start, end);
  for (const occurrence of occurrences) {
    items.push({
      kind: "chore",
      id: `${occurrence.chore.id}:${occurrence.memberId ?? "anyone"}:${occurrence.date}`,
      title: occurrence.chore.name,
      date: occurrence.date,
      memberId: occurrence.memberId,
      done: occurrence.done,
    });
  }

  return items.sort((a, b) => a.date.localeCompare(b.date));
}
