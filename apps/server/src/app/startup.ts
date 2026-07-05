import { runMigrations } from "@/lib/db/migrate";
import { seedCatalog } from "@/lib/db/seed-catalog";
import { seedRecipes } from "@/lib/db/seed-recipes";

export async function runStartup() {
  runMigrations();
  await seedCatalog();
  await seedRecipes();
  console.log("FamilyPlate server ready — version 1.0.0");
}
