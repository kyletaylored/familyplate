import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { familyMembers } from "@/lib/db/schema";
import { getBalance } from "@/lib/chores/getBalance";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.id, params.id),
  });
  if (!member) return err(ErrorCodes.NOT_FOUND, "Family member not found", 404);

  const balance = await getBalance(params.id);
  return ok(balance);
}
