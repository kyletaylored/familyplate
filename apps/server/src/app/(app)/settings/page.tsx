import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { familyMembers, memberAvoidances, settings as settingsTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { SettingsForm } from "./settings-form";
import { FamilyMembersSection } from "./family-members-section";

export default async function SettingsPage() {
  await requireUser();

  const [members, allSettings] = await Promise.all([
    db.select().from(familyMembers),
    db.select().from(settingsTable),
  ]);

  const membersWithAvoidances = await Promise.all(
    members.map(async (member) => ({
      ...member,
      avoidances: await db
        .select()
        .from(memberAvoidances)
        .where(eq(memberAvoidances.memberId, member.id)),
    })),
  );

  const settingsMap: Record<string, string> = {};
  for (const row of allSettings) {
    if (!row.key.includes("pin_hash") && !row.key.includes("gemini_api_key")) {
      settingsMap[row.key] = row.value ?? "";
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-lg font-semibold">Settings</h1>

      <section>
        <h2 className="mb-3 text-base font-medium">Household &amp; meal planning</h2>
        <SettingsForm initial={settingsMap} />
      </section>

      <section>
        <h2 className="mb-3 text-base font-medium">Family members</h2>
        <FamilyMembersSection members={membersWithAvoidances} />
      </section>
    </div>
  );
}
