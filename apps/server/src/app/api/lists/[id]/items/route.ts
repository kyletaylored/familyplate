import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { CreateListItemSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { lists, listItems, familyMembers } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const list = await db.query.lists.findFirst({ where: eq(lists.id, params.id) });
  if (!list) return err(ErrorCodes.NOT_FOUND, "List not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = CreateListItemSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const adderMember = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });
  const existingItems = await db.select().from(listItems).where(eq(listItems.listId, params.id));

  const item = {
    id: randomUUID(),
    listId: params.id,
    label: parsed.data.label,
    sortOrder: existingItems.length,
    addedByMemberId: adderMember?.id ?? null,
  };
  await db.insert(listItems).values(item);

  return ok(item, 201);
}
