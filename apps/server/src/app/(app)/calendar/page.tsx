import { requireUser } from "@/lib/auth/session";
import { getUnifiedRange } from "@/lib/calendar/getUnifiedRange";
import { CalendarView } from "./calendar-view";

function currentWeekStart(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() + diff);
  return monday.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function CalendarPage() {
  await requireUser();
  const weekStart = currentWeekStart();
  const weekEnd = addDays(weekStart, 6);
  const items = await getUnifiedRange(weekStart, weekEnd);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Calendar</h1>
        <p className="text-sm text-muted-foreground">
          Meals, tasks, and events for the week, plus today&apos;s chores.
        </p>
      </div>
      <CalendarView weekStart={weekStart} items={items} />
    </div>
  );
}
