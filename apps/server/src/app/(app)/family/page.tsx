import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { familyMembers, memberAvoidances } from "@/lib/db/schema";
import { FamilyMembersSection } from "./family-members-section";

export default async function FamilyPage() {
  const user = await requireUser();
  const isAdmin = hasRole(user, "admin");

  const members = await db.select().from(familyMembers);
  const membersWithAvoidances = await Promise.all(
    members.map(async (member) => ({
      ...member,
      avoidances: await db
        .select()
        .from(memberAvoidances)
        .where(eq(memberAvoidances.memberId, member.id)),
    })),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Family</h1>
        <p className="text-sm text-muted-foreground">
          Manage who&apos;s in your household — names, icons, and what they avoid eating.
        </p>
      </div>
      <FamilyMembersSection members={membersWithAvoidances} canManageLogins={isAdmin} />
    </div>
  );
}
