import type { FamilyMember } from "@/lib/db/schema";

export type CalendarViewKind = "day" | "week" | "month" | "agenda";

export interface CalendarFilters {
  events: boolean;
  meals: boolean;
  tasks: boolean;
  chores: boolean;
}

export const DEFAULT_FILTERS: CalendarFilters = {
  events: true,
  meals: true,
  tasks: true,
  chores: false, // chores mostly live on their own page; off by default here
};

export type CalendarMember = Pick<FamilyMember, "id" | "name" | "avatarColor">;
