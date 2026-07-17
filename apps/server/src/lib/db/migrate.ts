import { pathToFileURL } from "node:url";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "./client";

export function runMigrations() {
  migrate(db, { migrationsFolder: "./drizzle" });
}

// ESM equivalent of the CJS `require.main === module` check — true only
// when this file is the actual entry point (`tsx src/lib/db/migrate.ts`),
// not when some other module imports `runMigrations` from it (e.g. the
// test setup).
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  runMigrations();
  console.log("Migrations complete");
}
