import type { UnifiedCalendarItem } from "@home-cms/shared";
import { hexToRgba } from "@/lib/utils";

// Same "open pool has no member color" fallback used on the Chores page
// (chores-view.tsx) — reused here so an unassigned task/event/chore on the
// calendar visually matches an unassigned chore on the Chores page.
export const ANYONE_COLOR = "#2d6a4f";

const KIND_LABEL: Record<UnifiedCalendarItem["kind"], string> = {
  event: "Event",
  meal: "Meal",
  task: "Task",
  chore: "Chore",
};

// Meals are never member-assigned (no memberId on the meal variant), so
// they always render by kind color — amber, matching the previous
// kind-only scheme this generalizes.
const MEAL_COLOR = "#d97706";

export interface ItemColor {
  label: string;
  color: string;
  bg: string;
}

type MemberLookup = Record<string, { avatarColor: string | null } | undefined>;

// Member color takes precedence for task/event/chore (whichever member the
// item is attributed to); meal always stays kind-colored since it has no
// member attribution to color by.
export function resolveItemColor(item: UnifiedCalendarItem, membersById: MemberLookup): ItemColor {
  const label = KIND_LABEL[item.kind];

  if (item.kind === "meal") {
    return { label, color: MEAL_COLOR, bg: hexToRgba(MEAL_COLOR, 0.1) };
  }

  const memberId = item.kind === "chore" || item.kind === "task" || item.kind === "event" ? item.memberId : null;
  const color = memberId ? membersById[memberId]?.avatarColor ?? ANYONE_COLOR : ANYONE_COLOR;
  return { label, color, bg: hexToRgba(color, 0.1) };
}
