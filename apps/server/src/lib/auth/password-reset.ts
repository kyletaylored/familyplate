import { randomBytes, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { passwordResetTokens, users, type User } from "@/lib/db/schema";

const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

// Returns the raw token to embed in the emailed reset link. Only its hash is
// stored — unlike refresh tokens (httpOnly cookie only), this one is also
// emailed and sits in a mail server/inbox indefinitely, so a DB leak alone
// shouldn't be enough to replay a working reset link.
export async function createPasswordResetToken(userId: string): Promise<string> {
  const rawToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS).toISOString();

  await db.insert(passwordResetTokens).values({
    tokenHash: hashToken(rawToken),
    userId,
    expiresAt,
  });

  return rawToken;
}

// Single-use: the row is deleted on any successful lookup, whether or not
// the caller goes on to actually change the password.
export async function consumePasswordResetToken(rawToken: string): Promise<User | null> {
  const tokenHash = hashToken(rawToken);
  const row = await db.query.passwordResetTokens.findFirst({
    where: eq(passwordResetTokens.tokenHash, tokenHash),
  });
  if (!row) return null;

  await db.delete(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash));

  if (new Date(row.expiresAt).getTime() < Date.now()) return null;

  const user = await db.query.users.findFirst({ where: eq(users.id, row.userId) });
  return user ?? null;
}
