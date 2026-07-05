import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dbDir = mkdtempSync(path.join(tmpdir(), "familyplate-test-"));
process.env.DATABASE_PATH = path.join(dbDir, `test-${randomUUID()}.db`);
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";
process.env.JWT_ACCESS_EXPIRY = "15m";
process.env.JWT_REFRESH_EXPIRY = "30d";
process.env.ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef";

// Dynamic imports so DATABASE_PATH is set before db/client.ts is ever evaluated
// (static imports in this file would be hoisted above the env assignment above).
const { runMigrations } = await import("@/lib/db/migrate");
runMigrations();
