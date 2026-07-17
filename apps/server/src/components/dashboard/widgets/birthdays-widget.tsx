"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/avatar-shared";
import type { UpcomingBirthday } from "@/lib/family/getUpcomingBirthdays";

function daysUntilLabel(daysUntil: number): string {
  if (daysUntil === 0) return "Today!";
  if (daysUntil === 1) return "Tomorrow";
  return `In ${daysUntil} days`;
}

export function BirthdaysWidget({ birthdays }: { birthdays: UpcomingBirthday[] }) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">Upcoming Birthdays</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {birthdays.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No birthdays set. Add one from a member&apos;s profile in Settings.
          </p>
        ) : (
          <ul className="space-y-2">
            {birthdays.map((b) => (
              <li key={b.memberId} className="flex items-center gap-2 text-sm">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: b.avatarColor ?? "#6366f1" }}
                >
                  {initials(b.name)}
                </span>
                <span className="truncate flex-1">{b.name}</span>
                <span className="text-xs text-muted-foreground">{daysUntilLabel(b.daysUntil)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
