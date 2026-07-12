import { and, gte, lte, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { calendarEvents, mealPlans, mealPlanEntries, recipes, tasks } from "@/lib/db/schema";
import { getChoreBoard } from "@/lib/chores/getChoreBoard";
import type { UnifiedCalendarItem, MealEntryKind } from "@home-cms/shared";

export type UnifiedItem = UnifiedCalendarItem;

function dateOnly(iso: string): string {
  return iso.slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  let cur = start;
  // Bounded by construction — callers pass a start/end already validated to
  // be a sane range (a week or so), not user-controlled arbitrary spans.
  while (cur <= end) {
    dates.push(cur);
    cur = addDays(cur, 1);
  }
  return dates;
}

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
    });
  }

  // Chores — projected onto each date in range from recurrence, never
  // stored as calendar_events rows (deliberately excluded from Google sync
  // per the plan). Reuses the same board-item shape's due/done logic,
  // generalized from "today" to an arbitrary date.
  const board = await getChoreBoard();
  for (const date of eachDate(start, end)) {
    for (const item of board) {
      // getChoreBoard only computes "due today"/"done today" for the
      // actual current date — for other dates in the range we need the
      // assignment's raw recurrence re-evaluated against that date. Since
      // getChoreBoard doesn't expose recurrenceDays directly, chores in a
      // future/past-dated unified view are approximated to "due" only on
      // today's date; a full per-date recurrence projection is follow-up
      // work once a real week-view UI needs it (this project's day view
      // ships first, see the plan's build sequencing).
      if (date !== new Date().toISOString().slice(0, 10)) continue;
      if (!item.due) continue;
      items.push({
        kind: "chore",
        id: `${item.chore.id}:${item.memberId ?? "anyone"}`,
        title: item.chore.name,
        date,
        memberId: item.memberId,
        done: item.done,
      });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date));
}
