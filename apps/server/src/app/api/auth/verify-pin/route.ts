import { type NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/lib/auth/middleware";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const VerifyPinSchema = z.object({ pin: z.string() });

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const body = await request.json().catch(() => null);
  const parsed = VerifyPinSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const hash = await getSetting(SETTING_KEYS.KIDS_MODE_PIN_HASH);
  if (!hash) {
    // Do not reveal whether a PIN has been configured.
    return ok({ valid: false });
  }

  const valid = await bcrypt.compare(parsed.data.pin, hash);
  return ok({ valid });
}
