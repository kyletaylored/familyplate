import type { ChoreAssignment } from "@/lib/db/schema";

// ISO weekday convention used everywhere else in this app (0=Mon..6=Sun,
// same as mealPlanEntries.dayOfWeek) — JS's getDay() is 0=Sun..6=Sat, so it
// needs remapping.
export function isoDayOfWeek(date: Date): number {
  const jsDay = date.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function isDueToday(
  assignment: Pick<ChoreAssignment, "recurrence" | "recurrenceDays">,
  today = new Date(),
): boolean {
  if (assignment.recurrence === "daily") return true;
  if (assignment.recurrence === "once") return true; // "once" chores show until their first-ever completion, handled by the caller
  if (assignment.recurrence === "weekly") {
    const days: number[] = assignment.recurrenceDays ? JSON.parse(assignment.recurrenceDays) : [];
    return days.includes(isoDayOfWeek(today));
  }
  return false;
}
