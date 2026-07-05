import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/middleware";
import { ok } from "@/lib/api/response";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const { user } = authResult;

  return ok({
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
  });
}
