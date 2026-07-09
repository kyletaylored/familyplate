import { eq, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users, type User } from "@/lib/db/schema";

// Login accepts either the username or the account's email — both the web
// server action and the mobile API route call this instead of querying
// users.username directly, so the two entry points can't drift.
export async function findUserByLoginIdentifier(identifier: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: or(eq(users.username, identifier), eq(users.email, identifier)),
  });
  return user ?? null;
}
