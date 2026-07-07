import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

// Recipe image uploads live next to the SQLite file (same DATABASE_PATH-relative
// directory the Docker volume already mounts), so they persist the same way
// the database does — see docker-compose.yml's `familyplate_data` volume.
const databasePath = process.env.DATABASE_PATH ?? "./data/familyplate.db";
export const UPLOADS_DIR = resolve(join(dirname(databasePath), "uploads", "recipes"));

const ALLOWED_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function extensionForMimeType(mimeType: string): string | null {
  return ALLOWED_EXTENSIONS[mimeType] ?? null;
}

export function saveRecipeImage(recipeId: string, mimeType: string, data: Buffer): string {
  const ext = extensionForMimeType(mimeType);
  if (!ext) throw new Error("Unsupported image type");

  mkdirSync(UPLOADS_DIR, { recursive: true });
  const filename = `${recipeId}-${Date.now()}.${ext}`;
  writeFileSync(join(UPLOADS_DIR, filename), data);
  return `/api/uploads/recipes/${filename}`;
}

// Guards against path traversal (`../../etc/passwd`) — filename must resolve
// to a path directly inside UPLOADS_DIR.
export function readUploadedFile(filename: string): Buffer | null {
  const filePath = resolve(join(UPLOADS_DIR, filename));
  if (!filePath.startsWith(UPLOADS_DIR + sep)) return null;
  if (!existsSync(filePath)) return null;
  return readFileSync(filePath);
}
