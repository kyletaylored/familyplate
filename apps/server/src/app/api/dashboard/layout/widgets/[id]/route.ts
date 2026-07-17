import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateDashboardWidgetConfigRequestSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { dashboardLayouts, dashboardLayoutWidgets } from "@/lib/db/schema";
import { resolveMemberId } from "@/lib/dashboard/layoutHelpers";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

// Verifies the widget row belongs to a dashboard_layouts row owned by the
// given member — without this, any authenticated user could read/mutate
// another household member's widget row by guessing its id. Shared by
// PATCH and DELETE below.
async function findOwnedWidget(widgetId: string, memberId: string) {
  const widgetRow = await db.query.dashboardLayoutWidgets.findFirst({
    where: eq(dashboardLayoutWidgets.id, widgetId),
  });
  if (!widgetRow) return null;
  const layout = await db.query.dashboardLayouts.findFirst({ where: eq(dashboardLayouts.id, widgetRow.layoutId) });
  if (!layout || layout.memberId !== memberId) return null;
  return widgetRow;
}

// Sets a widget instance's configJson — e.g. list_preview's { listId }.
// Each widget type owns its own config shape; this route is a passthrough,
// not a per-type validator.
export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const memberId = await resolveMemberId(authResult.user.id);
  if (!memberId) return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdateDashboardWidgetConfigRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const widgetRow = await findOwnedWidget(params.id, memberId);
  if (!widgetRow) return err(ErrorCodes.NOT_FOUND, "Widget not found", 404);

  await db
    .update(dashboardLayoutWidgets)
    .set({ configJson: parsed.data.configJson })
    .where(eq(dashboardLayoutWidgets.id, params.id));

  return ok({ id: params.id, configJson: parsed.data.configJson });
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const memberId = await resolveMemberId(authResult.user.id);
  if (!memberId) return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);

  const widgetRow = await findOwnedWidget(params.id, memberId);
  if (!widgetRow) return err(ErrorCodes.NOT_FOUND, "Widget not found", 404);

  await db.delete(dashboardLayoutWidgets).where(eq(dashboardLayoutWidgets.id, params.id));
  return ok({});
}
