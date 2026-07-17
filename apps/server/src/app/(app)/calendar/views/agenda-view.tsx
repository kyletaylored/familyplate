"use client";

import type { UnifiedCalendarItem } from "@home-cms/shared";
import { resolveItemColor } from "@/lib/calendar/item-color";
import type { CalendarMember } from "../types";

// Chronological, grouped by date. UnifiedCalendarItem only carries a plain
// `date`, not a time-of-day, for meal/task/chore kinds — so this groups by
// day rather than claiming a precise same-day ordering the data doesn't
// support. The "today" group is marked distinctly, standing in for a
// current-time marker until per-item times are available.
export function AgendaView({
  days,
  items,
  members,
  today,
}: {
  days: string[];
  items: UnifiedCalendarItem[];
  members: CalendarMember[];
  today: string;
}) {
  const membersById = Object.fromEntries(members.map((m) => [m.id, m]));

  return (
    <div className="space-y-3">
      {days.map((date) => {
        const dayItems = items.filter((item) => item.date === date);
        if (!dayItems.length) return null;
        const isToday = date === today;
        return (
          <div key={date} className="flex gap-3">
            <div className="w-16 shrink-0 pt-1 text-right">
              <p className={`text-sm font-bold ${isToday ? "text-primary" : ""}`}>{date.slice(8, 10)}</p>
              <p className="text-[10px] uppercase text-muted-foreground">
                {new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}
              </p>
            </div>
            <div className="flex-1 space-y-1.5 border-l-2 pl-3" style={{ borderColor: isToday ? "var(--primary)" : "var(--border)" }}>
              {dayItems.map((item) => {
                const itemColor = resolveItemColor(item, membersById);
                const memberId = item.kind === "meal" ? null : item.memberId;
                const member = memberId ? membersById[memberId] : undefined;
                return (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="flex items-center gap-2 rounded-[7px] border-l-[3px] px-2 py-1.5"
                    style={{ backgroundColor: itemColor.bg, borderLeftColor: itemColor.color }}
                  >
                    <span className="text-[9px] font-bold uppercase" style={{ color: itemColor.color }}>
                      {itemColor.label}
                    </span>
                    <span className="flex-1 truncate text-xs font-semibold">{item.title}</span>
                    {member && <span className="text-[10px] text-muted-foreground">{member.name}</span>}
                    {((item.kind === "task" && item.completed) || (item.kind === "chore" && item.done)) && (
                      <span className="text-[10px] text-muted-foreground">Done</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {days.every((date) => !items.some((item) => item.date === date)) && (
        <p className="p-4 text-center text-sm text-muted-foreground">Nothing in this range.</p>
      )}
    </div>
  );
}
