import { randomUUID } from "node:crypto";
import { and, eq, gte, lte, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { calendarEvents, mealPlans, mealPlanEntries, recipes, tasks } from "@/lib/db/schema";

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Ensures meal entries / tasks inside [today, today+windowDays] that don't
// yet have a calendar_events projection get one — lazily, not for every
// occurrence that could ever exist (see calendar_events' schema comment).
// Chores are never materialized here; they're excluded from Google sync
// entirely per the plan.
export async function materializeCalendarEvents(windowDays = 60): Promise<{ created: number }> {
  let created = 0;
  const today = new Date().toISOString().slice(0, 10);
  const windowEnd = addDays(today, windowDays);

  // Meals
  const plans = await db
    .select()
    .from(mealPlans)
    .where(and(gte(mealPlans.weekStart, addDays(today, -6)), lte(mealPlans.weekStart, windowEnd)));
  if (plans.length) {
    const entries = await db
      .select()
      .from(mealPlanEntries)
      .where(inArray(mealPlanEntries.planId, plans.map((p) => p.id)));
    const existingProjections = entries.length
      ? await db
          .select()
          .from(calendarEvents)
          .where(
            and(
              eq(calendarEvents.sourceType, "meal_plan_entry"),
              inArray(calendarEvents.sourceId, entries.map((e) => e.id)),
            ),
          )
      : [];
    const recipeIds = entries.map((e) => e.recipeId).filter((id): id is string => id !== null);
    const entryRecipes = recipeIds.length
      ? await db.select().from(recipes).where(inArray(recipes.id, recipeIds))
      : [];

    for (const entry of entries) {
      const plan = plans.find((p) => p.id === entry.planId);
      if (!plan) continue;
      const date = addDays(plan.weekStart, entry.dayOfWeek);
      if (date < today || date > windowEnd) continue;
      if (existingProjections.some((p) => p.sourceId === entry.id)) continue;

      const recipe = entry.recipeId ? entryRecipes.find((r) => r.id === entry.recipeId) : undefined;
      const title =
        entry.entryKind === "freeform"
          ? (entry.freeformLabel ?? "Meal")
          : entry.entryKind === "leftovers"
            ? "Leftovers"
            : (recipe?.name ?? "Meal");
      await db.insert(calendarEvents).values({
        id: randomUUID(),
        title,
        startAt: `${date}T18:00:00`,
        endAt: `${date}T19:00:00`,
        allDay: 0,
        sourceType: "meal_plan_entry",
        sourceId: entry.id,
      });
      created++;
    }
  }

  // Tasks
  const dueTasks = await db.select().from(tasks);
  const relevantTasks = dueTasks.filter((t) => {
    if (!t.dueAt) return false;
    const date = t.dueAt.slice(0, 10);
    return date >= today && date <= windowEnd;
  });
  const existingTaskProjections = relevantTasks.length
    ? await db
        .select()
        .from(calendarEvents)
        .where(
          and(
            eq(calendarEvents.sourceType, "task"),
            inArray(calendarEvents.sourceId, relevantTasks.map((t) => t.id)),
          ),
        )
    : [];
  for (const task of relevantTasks) {
    if (existingTaskProjections.some((p) => p.sourceId === task.id)) continue;
    const start = task.dueAt!;
    const end = new Date(new Date(start).getTime() + 30 * 60_000).toISOString().slice(0, 19);
    await db.insert(calendarEvents).values({
      id: randomUUID(),
      title: task.title,
      startAt: start,
      endAt: end,
      allDay: 0,
      sourceType: "task",
      sourceId: task.id,
    });
    created++;
  }

  return { created };
}
