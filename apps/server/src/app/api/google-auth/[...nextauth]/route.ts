import NextAuth from "next-auth";
import { type NextRequest } from "next/server";
import { getAuthOptions } from "@/lib/auth/next-auth";

// Built per-request, not once at module load, so a DB-stored Google OAuth
// credential override takes effect immediately — see getAuthOptions().
async function handler(req: NextRequest, ctx: { params: Promise<{ nextauth: string[] }> }) {
  return NextAuth(await getAuthOptions())(req, ctx);
}

export { handler as GET, handler as POST };
