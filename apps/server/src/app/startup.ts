import { runMigrations } from "@/lib/db/migrate";
import { seedCatalog } from "@/lib/db/seed-catalog";
import { seedRecipes } from "@/lib/db/seed-recipes";
import { backfillAdminFamilyMembers } from "@/lib/db/backfill";

export async function runStartup() {
  runMigrations();
  await seedCatalog();
  await seedRecipes();
  await backfillAdminFamilyMembers();
  console.log("FamilyPlate server ready — version 1.0.0");
}
