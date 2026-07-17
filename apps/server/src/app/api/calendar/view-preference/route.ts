import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateCalendarViewPreferenceSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { familyMembers } from "@/lib/db/schema";
import { getViewPreference, upsertViewPreference } from "@/lib/calendar/viewPreferences";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const DEFAULT_PREFERENCE = {
  id: "",
  memberId: "",
  defaultView: "week" as const,
  filterEvents: true,
  filterMeals: true,
  filterTasks: true,
  filterChores: false,
  updatedAt: null,
};

async function resolveMember(userId: string) {
  return db.query.familyMembers.findFirst({ where: eq(familyMembers.userId, userId) });
}

// Preferences are per family_member (not per user) — a login with no
// linked member row (shouldn't normally happen, see backfill.ts) falls
// back to the defaults rather than erroring, since there's nowhere to
// persist a preference for it.
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await resolveMember(authResult.user.id);
  if (!member) return ok(DEFAULT_PREFERENCE);

  const preference = await getViewPreference(member.id);
  return ok(preference ?? { ...DEFAULT_PREFERENCE, memberId: member.id });
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await resolveMember(authResult.user.id);
  if (!member) {
    return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateCalendarViewPreferenceSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const preference = await upsertViewPreference(member.id, parsed.data);
  return ok(preference);
}
