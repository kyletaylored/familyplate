import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { settings as settingsTable } from "@/lib/db/schema";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  await requireUser();

  const allSettings = await db.select().from(settingsTable);

  const settingsMap: Record<string, string> = {};
  for (const row of allSettings) {
    if (!row.key.includes("pin_hash") && !row.key.includes("gemini_api_key")) {
      settingsMap[row.key] = row.value ?? "";
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="flex items-center gap-2 text-lg font-semibold">
        <span aria-hidden>🌿</span> Settings
      </h1>

      <SettingsForm initial={settingsMap} />
    </div>
  );
}
