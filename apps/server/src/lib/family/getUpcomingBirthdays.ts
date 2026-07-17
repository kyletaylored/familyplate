export interface UpcomingBirthday {
  memberId: string;
  name: string;
  avatarColor: string | null;
  birthday: string; // 'MM-DD'
  daysUntil: number;
}

interface MemberInput {
  id: string;
  name: string;
  avatarColor: string | null;
  birthday: string | null;
}

// Pure function (no DB access) so the day-of-year wraparound logic is
// directly unit-testable — dates are plain UTC calendar days, matching the
// convention in lib/calendar/dateRange.ts, to avoid local-timezone drift
// shifting which day a birthday falls on.
export function computeUpcomingBirthdays(
  members: MemberInput[],
  today: string,
  withinDays = 60,
): UpcomingBirthday[] {
  const todayDate = new Date(`${today}T00:00:00Z`);
  const year = todayDate.getUTCFullYear();

  const results: UpcomingBirthday[] = [];
  for (const member of members) {
    if (!member.birthday) continue;
    const [month, day] = member.birthday.split("-").map(Number);
    if (!month || !day) continue;

    let next = new Date(Date.UTC(year, month - 1, day));
    if (next < todayDate) {
      next = new Date(Date.UTC(year + 1, month - 1, day));
    }
    const daysUntil = Math.round((next.getTime() - todayDate.getTime()) / 86_400_000);
    if (daysUntil > withinDays) continue;

    results.push({
      memberId: member.id,
      name: member.name,
      avatarColor: member.avatarColor,
      birthday: member.birthday,
      daysUntil,
    });
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}
