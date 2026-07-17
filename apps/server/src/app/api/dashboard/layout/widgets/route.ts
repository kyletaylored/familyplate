import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { AddDashboardWidgetRequestSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { dashboardLayoutWidgets, dashboardWidgetDefinitions } from "@/lib/db/schema";
import { resolveMemberId, ensureLayoutId } from "@/lib/dashboard/layoutHelpers";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const memberId = await resolveMemberId(authResult.user.id);
  if (!memberId) return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);

  const body = await request.json().catch(() => null);
  const parsed = AddDashboardWidgetRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const definition = await db.query.dashboardWidgetDefinitions.findFirst({
    where: eq(dashboardWidgetDefinitions.id, parsed.data.widgetDefinitionId),
  });
  if (!definition) return err(ErrorCodes.NOT_FOUND, "Unknown widget type", 404);

  const layoutId = await ensureLayoutId(memberId);
  const existingWidgets = await db.query.dashboardLayoutWidgets.findMany({
    where: eq(dashboardLayoutWidgets.layoutId, layoutId),
  });
  if (existingWidgets.some((w) => w.widgetDefinitionId === definition.id)) {
    return err(ErrorCodes.VALIDATION_ERROR, "This widget is already on your dashboard", 400);
  }

  const nextSortOrder = existingWidgets.reduce((max, w) => Math.max(max, w.sortOrder), -1) + 1;
  // Placed at the bottom-left, below every already-positioned widget.
  // Widgets added before react-grid-layout existed have null gridY/
  // heightRows and are excluded from this — the client self-heals their
  // position into real coordinates on the next layout save (see
  // dashboard-grid.tsx), so this heuristic only needs to account for
  // widgets that already have real grid data.
  const placedWidgets = existingWidgets.filter((w) => w.gridY !== null && w.heightRows !== null);
  const nextY = placedWidgets.reduce((max, w) => Math.max(max, (w.gridY ?? 0) + (w.heightRows ?? 1)), 0);
  const row = {
    id: randomUUID(),
    layoutId,
    widgetDefinitionId: definition.id,
    sortOrder: nextSortOrder,
    gridX: 0,
    gridY: nextY,
    widthCols: definition.defaultWidthCols,
    heightRows: definition.defaultHeightRows,
  };
  await db.insert(dashboardLayoutWidgets).values(row);

  return ok({ ...row, label: definition.label }, 201);
}
