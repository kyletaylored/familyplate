import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { CreateListSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { lists, listItems, familyMembers } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const allLists = await db.select().from(lists).where(eq(lists.active, 1));
  const withItems = await Promise.all(
    allLists.map(async (list) => ({
      ...list,
      items: await db.select().from(listItems).where(eq(listItems.listId, list.id)),
    })),
  );
  return ok(withItems);
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const body = await request.json().catch(() => null);
  const parsed = CreateListSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const creatorMember = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });

  const list = {
    id: randomUUID(),
    name: parsed.data.name,
    icon: parsed.data.icon ?? null,
    createdByMemberId: creatorMember?.id ?? null,
  };
  await db.insert(lists).values(list);

  return ok({ ...list, items: [] }, 201);
}
