import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { ReorderDashboardWidgetsRequestSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { dashboardLayouts, dashboardLayoutWidgets } from "@/lib/db/schema";
import { resolveMemberId } from "@/lib/dashboard/layoutHelpers";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

// Persists a drag-and-drop-and-resize layout from the dashboard's
// react-grid-layout grid — gridX/gridY/widthCols/heightRows are now the
// real positioning signal (see DATA_MODEL.md). sortOrder is still derived
// and stored alongside (y * 1000 + x, i.e. reading order) so the
// non-interactive fallback list (narrow viewports, or a member who hasn't
// loaded the grid's JS yet) still renders top-to-bottom sensibly. Body is
// the complete new layout for the member's widgets; every id must already
// belong to that member's layout, or the whole request is rejected rather
// than partially applied.
export async function PUT(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const memberId = await resolveMemberId(authResult.user.id);
  if (!memberId) return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);

  const body = await request.json().catch(() => null);
  const parsed = ReorderDashboardWidgetsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const layout = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.memberId, memberId) });
  if (!layout) return err(ErrorCodes.NOT_FOUND, "No dashboard layout to reorder", 404);

  const existingWidgets = await db.query.dashboardLayoutWidgets.findMany({
    where: eq(dashboardLayoutWidgets.layoutId, layout.id),
  });
  const existingIds = new Set(existingWidgets.map((w) => w.id));
  const requestedEntries = parsed.data.layout;
  const isValidLayout =
    requestedEntries.length === existingIds.size && requestedEntries.every((entry) => existingIds.has(entry.id));
  if (!isValidLayout) {
    return err(ErrorCodes.VALIDATION_ERROR, "layout must cover exactly the widgets on this layout", 400);
  }

  for (const entry of requestedEntries) {
    await db
      .update(dashboardLayoutWidgets)
      .set({
        gridX: entry.x,
        gridY: entry.y,
        widthCols: entry.w,
        heightRows: entry.h,
        sortOrder: entry.y * 1000 + entry.x,
      })
      .where(eq(dashboardLayoutWidgets.id, entry.id));
  }

  return ok({});
}
