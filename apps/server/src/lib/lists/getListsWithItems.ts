import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { lists, listItems } from "@/lib/db/schema";

// Shared by GET /api/lists, GET /api/lists/[id], and the dashboard's
// list_preview widget — previously each did its own inline
// list-then-per-list-items query.
export async function getListWithItems(listId: string) {
  const list = await db.query.lists.findFirst({ where: eq(lists.id, listId) });
  if (!list) return null;
  const items = await db.select().from(listItems).where(eq(listItems.listId, listId));
  return { ...list, items };
}

export async function getActiveListsWithItems() {
  const allLists = await db.select().from(lists).where(eq(lists.active, 1));
  return Promise.all(
    allLists.map(async (list) => ({
      ...list,
      items: await db.select().from(listItems).where(eq(listItems.listId, list.id)),
    })),
  );
}
