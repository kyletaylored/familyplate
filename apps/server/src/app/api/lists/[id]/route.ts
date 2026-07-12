import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateListSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { lists, listItems } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const list = await db.query.lists.findFirst({ where: eq(lists.id, params.id) });
  if (!list) return err(ErrorCodes.NOT_FOUND, "List not found", 404);

  const items = await db.select().from(listItems).where(eq(listItems.listId, params.id));
  return ok({ ...list, items });
}

export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const existing = await db.query.lists.findFirst({ where: eq(lists.id, params.id) });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "List not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdateListSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db.update(lists).set(parsed.data).where(eq(lists.id, params.id));

  const updated = await db.query.lists.findFirst({ where: eq(lists.id, params.id) });
  return ok(updated);
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const existing = await db.query.lists.findFirst({ where: eq(lists.id, params.id) });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "List not found", 404);

  // list_items cascades at the DB level (fresh CREATE TABLE, verified
  // against a test DB) — no manual cleanup needed.
  await db.delete(lists).where(eq(lists.id, params.id));
  return ok({});
}
