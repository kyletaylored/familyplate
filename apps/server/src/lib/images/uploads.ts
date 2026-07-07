import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

// User-generated image uploads (recipe photos, profile avatars) live next to
// the SQLite file (same DATABASE_PATH-relative directory the Docker volume
// already mounts), so they persist the same way the database does — see
// docker-compose.yml's `familyplate_data` volume.
const databasePath = process.env.DATABASE_PATH ?? "./data/familyplate.db";
const UPLOADS_ROOT = resolve(join(dirname(databasePath), "uploads"));
export const UPLOADS_DIR = join(UPLOADS_ROOT, "recipes");
export const AVATAR_UPLOADS_DIR = join(UPLOADS_ROOT, "avatars");

const ALLOWED_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function extensionForMimeType(mimeType: string): string | null {
  return ALLOWED_EXTENSIONS[mimeType] ?? null;
}

function saveImage(dir: string, publicPrefix: string, id: string, mimeType: string, data: Buffer): string {
  const ext = extensionForMimeType(mimeType);
  if (!ext) throw new Error("Unsupported image type");

  mkdirSync(dir, { recursive: true });
  const filename = `${id}-${Date.now()}.${ext}`;
  writeFileSync(join(dir, filename), data);
  return `${publicPrefix}/${filename}`;
}

export function saveRecipeImage(recipeId: string, mimeType: string, data: Buffer): string {
  return saveImage(UPLOADS_DIR, "/api/uploads/recipes", recipeId, mimeType, data);
}

export function saveUserAvatar(userId: string, mimeType: string, data: Buffer): string {
  return saveImage(AVATAR_UPLOADS_DIR, "/api/uploads/avatars", userId, mimeType, data);
}

// Guards against path traversal (`../../etc/passwd`) — filename must resolve
// to a path directly inside the given upload directory.
function readFile(dir: string, filename: string): Buffer | null {
  const filePath = resolve(join(dir, filename));
  if (!filePath.startsWith(dir + sep)) return null;
  if (!existsSync(filePath)) return null;
  return readFileSync(filePath);
}

export function readUploadedFile(filename: string): Buffer | null {
  return readFile(UPLOADS_DIR, filename);
}

export function readUploadedAvatar(filename: string): Buffer | null {
  return readFile(AVATAR_UPLOADS_DIR, filename);
}
