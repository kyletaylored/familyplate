"use client";

import type { UnifiedCalendarItem } from "@home-cms/shared";
import { resolveItemColor } from "@/lib/calendar/item-color";
import { monthGridDates } from "@/lib/calendar/dateRange";
import type { CalendarMember } from "../types";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_VISIBLE_PER_DAY = 3;

export function MonthView({
  anchorDate,
  items,
  members,
  today,
  onSelectDate,
}: {
  anchorDate: string;
  items: UnifiedCalendarItem[];
  members: CalendarMember[];
  today: string;
  onSelectDate: (date: string) => void;
}) {
  const membersById = Object.fromEntries(members.map((m) => [m.id, m]));
  const days = monthGridDates(anchorDate);
  const currentMonth = anchorDate.slice(0, 7);

  return (
    // Fixed at 7 columns (the calendar metaphor doesn't collapse to fewer),
    // so a narrow viewport scrolls horizontally instead of cramming each
    // day cell down to illegibility — min-w-[640px] keeps every cell at a
    // readable ~90px+ even on a phone-width screen.
    <div className="overflow-x-auto rounded-[14px] border bg-card">
      <div className="min-w-[640px]">
        <div className="grid grid-cols-7 border-b border-border">
          {DAY_LABELS.map((label) => (
            <div key={label} className="p-2 text-center text-xs font-semibold text-muted-foreground">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((date) => {
            const dayItems = items.filter((item) => item.date === date);
            const isToday = date === today;
            const inMonth = date.slice(0, 7) === currentMonth;
            const visible = dayItems.slice(0, MAX_VISIBLE_PER_DAY);
            const hiddenCount = dayItems.length - visible.length;
            return (
              <button
                key={date}
                type="button"
                onClick={() => onSelectDate(date)}
                className={`flex min-h-[92px] flex-col items-stretch gap-1 border-b border-r border-border p-1.5 text-left last:border-r-0 hover:bg-secondary/50 ${
                  inMonth ? "" : "opacity-40"
                }`}
              >
                <span
                  className={`text-xs font-semibold ${isToday ? "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {date.slice(8, 10)}
                </span>
                <div className="flex flex-col gap-0.5">
                  {visible.map((item) => {
                    const itemColor = resolveItemColor(item, membersById);
                    return (
                      <span
                        key={`${item.kind}-${item.id}`}
                        className="truncate rounded-sm px-1 text-[10px] font-medium"
                        style={{ backgroundColor: itemColor.bg, color: itemColor.color }}
                      >
                        {item.title}
                      </span>
                    );
                  })}
                  {hiddenCount > 0 && (
                    <span className="text-[10px] text-muted-foreground">+{hiddenCount} more</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
