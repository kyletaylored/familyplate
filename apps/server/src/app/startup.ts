import { runMigrations } from "@/lib/db/migrate";
import { seedCatalog } from "@/lib/db/seed-catalog";
import { seedRecipes } from "@/lib/db/seed-recipes";
import { backfillAdminFamilyMembers } from "@/lib/db/backfill";
import { startSyncTimer } from "@/lib/calendar/syncEngine";

export async function runStartup() {
  runMigrations();
  await seedCatalog();
  await seedRecipes();
  await backfillAdminFamilyMembers();
  // No-ops per cycle if GCAL_ENABLED isn't set or no account has linked
  // Google Calendar yet — cheap to always start, not worth conditioning on
  // settings that can change at runtime via the Settings page.
  startSyncTimer();
  console.log("Home CMS server ready — version 1.0.0");
}
