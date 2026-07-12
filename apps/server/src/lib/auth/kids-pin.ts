import bcrypt from "bcryptjs";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";

// Shared by /api/auth/verify-pin and every bank-transaction write (redeem,
// payout) — "cash out" on the shared kiosk display needs the same PIN gate
// as exiting Kids Mode, not a separate role check.
export async function verifyKidsModePin(pin: string): Promise<boolean> {
  const hash = await getSetting(SETTING_KEYS.KIDS_MODE_PIN_HASH);
  if (!hash) return false; // no PIN configured — do not reveal that fact to the caller
  return bcrypt.compare(pin, hash);
}
