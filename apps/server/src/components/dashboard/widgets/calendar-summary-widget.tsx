"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { UnifiedCalendarItem } from "@home-cms/shared";

const KIND_LABEL: Record<UnifiedCalendarItem["kind"], string> = {
  event: "Event",
  meal: "Meal",
  task: "Task",
  chore: "Chore",
};

// Items are pre-filtered by the caller to "today through the next few
// days" and to non-chore kinds (calendar_summary is meant to be a quick
// glance at events/meals/tasks — chores get their own widget).
export function CalendarSummaryWidget({ items, today }: { items: UnifiedCalendarItem[]; today: string }) {
  const todayItems = items.filter((item) => item.date === today);
  const upcoming = items.filter((item) => item.date !== today).slice(0, 4);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">Today &amp; Upcoming</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Today</p>
          {todayItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing on the calendar today.</p>
          ) : (
            <ul className="space-y-1">
              {todayItems.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="flex items-center gap-2 text-sm">
                  <span className="text-xs font-semibold text-muted-foreground">{KIND_LABEL[item.kind]}</span>
                  <span className="truncate">{item.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {upcoming.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Upcoming</p>
            <ul className="space-y-1">
              {upcoming.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="flex items-center gap-2 text-sm">
                  <span className="text-xs text-muted-foreground">{item.date.slice(5)}</span>
                  <span className="truncate">{item.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Link href="/calendar" className="inline-block text-xs font-medium text-primary underline">
          Open calendar
        </Link>
      </CardContent>
    </Card>
  );
}
