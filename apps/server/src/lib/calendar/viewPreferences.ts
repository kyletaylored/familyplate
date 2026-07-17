import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { calendarViewPreferences, type CalendarViewPreference } from "@/lib/db/schema";
import type { CalendarViewPreference as CalendarViewPreferenceDto, UpdateCalendarViewPreferenceRequest } from "@home-cms/shared";

function toDto(row: CalendarViewPreference): CalendarViewPreferenceDto {
  return {
    id: row.id,
    memberId: row.memberId,
    defaultView: row.defaultView as CalendarViewPreferenceDto["defaultView"],
    filterEvents: Boolean(row.filterEvents),
    filterMeals: Boolean(row.filterMeals),
    filterTasks: Boolean(row.filterTasks),
    filterChores: Boolean(row.filterChores),
    updatedAt: row.updatedAt,
  };
}

export async function getViewPreference(memberId: string): Promise<CalendarViewPreferenceDto | null> {
  const row = await db.query.calendarViewPreferences.findFirst({
    where: eq(calendarViewPreferences.memberId, memberId),
  });
  return row ? toDto(row) : null;
}

// Upsert on the memberId unique index — one row per member, created lazily
// on first save rather than provisioned up front for every member.
export async function upsertViewPreference(
  memberId: string,
  update: UpdateCalendarViewPreferenceRequest,
): Promise<CalendarViewPreferenceDto> {
  const existing = await db.query.calendarViewPreferences.findFirst({
    where: eq(calendarViewPreferences.memberId, memberId),
  });

  const now = new Date().toISOString();
  if (!existing) {
    const row = {
      id: randomUUID(),
      memberId,
      defaultView: update.defaultView ?? "week",
      filterEvents: update.filterEvents ?? true ? 1 : 0,
      filterMeals: update.filterMeals ?? true ? 1 : 0,
      filterTasks: update.filterTasks ?? true ? 1 : 0,
      filterChores: update.filterChores ?? false ? 1 : 0,
      updatedAt: now,
    };
    await db.insert(calendarViewPreferences).values(row);
    return toDto(row as CalendarViewPreference);
  }

  const merged = {
    defaultView: update.defaultView ?? existing.defaultView,
    filterEvents: (update.filterEvents ?? Boolean(existing.filterEvents)) ? 1 : 0,
    filterMeals: (update.filterMeals ?? Boolean(existing.filterMeals)) ? 1 : 0,
    filterTasks: (update.filterTasks ?? Boolean(existing.filterTasks)) ? 1 : 0,
    filterChores: (update.filterChores ?? Boolean(existing.filterChores)) ? 1 : 0,
    updatedAt: now,
  };
  await db.update(calendarViewPreferences).set(merged).where(eq(calendarViewPreferences.memberId, memberId));
  return toDto({ ...existing, ...merged });
}
