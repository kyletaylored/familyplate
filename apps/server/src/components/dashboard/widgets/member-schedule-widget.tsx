"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/avatar-shared";
import { resolveItemColor, ANYONE_COLOR } from "@/lib/calendar/item-color";
import type { UnifiedCalendarItem } from "@home-cms/shared";

// The Cozyla/Skylight-style "Today's Schedule" widget: one column per
// family member, today's items as colored chips. Reuses resolveItemColor
// so a member's chip color always matches their avatar swatch, exactly as
// the main calendar does — no separate color scheme for the dashboard.
export function MemberScheduleWidget({
  items,
  today,
  members,
}: {
  items: UnifiedCalendarItem[];
  today: string;
  members: Array<{ id: string; name: string; avatarColor: string | null }>;
}) {
  const membersById = Object.fromEntries(members.map((m) => [m.id, m]));
  const todayItems = items.filter((item) => item.date === today);

  function itemMemberId(item: UnifiedCalendarItem): string | null {
    return item.kind === "chore" || item.kind === "task" || item.kind === "event" ? item.memberId : null;
  }

  const byMember = members.map((member) => ({
    member,
    items: todayItems.filter((item) => itemMemberId(item) === member.id),
  }));
  const unassigned = todayItems.filter((item) => item.kind === "meal" || itemMemberId(item) === null);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">Today by Person</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {byMember.map(({ member, items: memberItems }) => (
            <div key={member.id} className="min-w-0">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: member.avatarColor ?? "#6366f1" }}
                >
                  {initials(member.name)}
                </span>
                <span className="truncate text-xs font-semibold">{member.name}</span>
              </div>
              <div className="flex flex-col gap-1">
                {memberItems.length === 0 ? (
                  <span className="text-xs text-muted-foreground">Nothing today</span>
                ) : (
                  memberItems.map((item) => {
                    const itemColor = resolveItemColor(item, membersById);
                    return (
                      <span
                        key={`${item.kind}-${item.id}`}
                        className="truncate rounded px-1.5 py-0.5 text-xs"
                        style={{ backgroundColor: itemColor.bg, color: itemColor.color }}
                      >
                        {item.title}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          ))}
          {unassigned.length > 0 && (
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: ANYONE_COLOR }}
                >
                  ?
                </span>
                <span className="truncate text-xs font-semibold">Everyone</span>
              </div>
              <div className="flex flex-col gap-1">
                {unassigned.map((item) => {
                  const itemColor = resolveItemColor(item, membersById);
                  return (
                    <span
                      key={`${item.kind}-${item.id}`}
                      className="truncate rounded px-1.5 py-0.5 text-xs"
                      style={{ backgroundColor: itemColor.bg, color: itemColor.color }}
                    >
                      {item.title}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <Link href="/calendar" className="mt-3 inline-block text-xs font-medium text-primary underline">
          Open calendar
        </Link>
      </CardContent>
    </Card>
  );
}
