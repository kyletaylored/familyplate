import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/middleware";
import { listWritableCalendars } from "@/lib/calendar/sync";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const { user } = authResult;

  try {
    const calendars = await listWritableCalendars(user.id);
    return ok(calendars);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list calendars";
    return err(ErrorCodes.CALENDAR_ERROR, message.replace(/^CALENDAR_ERROR:\s*/, ""), 400);
  }
}
