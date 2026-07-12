import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { familyMembers } from "@/lib/db/schema";
import { getChoreBoard } from "@/lib/chores/getChoreBoard";
import { ChoresView } from "./chores-view";

export default async function ChoresPage() {
  const user = await requireUser();
  const canManage = hasRole(user, "family_manager");

  const [items, allMembers] = await Promise.all([getChoreBoard(), db.select().from(familyMembers)]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Chores</h1>
          <p className="text-sm text-muted-foreground">
            Today&apos;s chores, grouped by who&apos;s doing them.
          </p>
        </div>
      </div>
      <ChoresView items={items} members={allMembers} canManage={canManage} />
    </div>
  );
}
