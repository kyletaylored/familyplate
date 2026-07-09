import { type NextRequest } from "next/server";
import { and, eq, like } from "drizzle-orm";
import { CreateCatalogItemSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { ingredientCatalog } from "@/lib/db/schema";
import { randomUUID } from "node:crypto";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const url = new URL(request.url);
  const search = url.searchParams.get("search");
  const category = url.searchParams.get("category");
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "20"), 100);

  if (!search || search.trim().length < 1) {
    return err(ErrorCodes.VALIDATION_ERROR, "search must be at least 1 character", 400);
  }

  const conditions = [
    like(ingredientCatalog.nameNormalized, `%${search.toLowerCase().trim()}%`),
  ];
  if (category) conditions.push(eq(ingredientCatalog.category, category));

  const results = await db
    .select()
    .from(ingredientCatalog)
    .where(and(...conditions))
    .limit(limit);

  return ok(results);
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const body = await request.json().catch(() => null);
  const parsed = CreateCatalogItemSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const nameNormalized = parsed.data.name.toLowerCase().trim();
  const existing = await db
    .select()
    .from(ingredientCatalog)
    .where(eq(ingredientCatalog.nameNormalized, nameNormalized))
    .limit(1);
  if (existing.length > 0) {
    return ok(existing[0], 200);
  }

  const item = {
    id: randomUUID(),
    name: parsed.data.name,
    nameNormalized,
    category: parsed.data.category,
    isBuiltin: 0,
  };
  await db.insert(ingredientCatalog).values(item);

  return ok(item, 201);
}
