import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import type { UnitsPreferences } from "./units-context";

// Server-only — reads the household-wide unit settings. Shared by both the
// (app) and (kiosk) layouts so neither drifts from the other.
export async function getUnitsPreferences(): Promise<UnitsPreferences> {
  const [temperature, currency, timeFormat] = await Promise.all([
    getSetting(SETTING_KEYS.UNIT_TEMPERATURE),
    getSetting(SETTING_KEYS.UNIT_CURRENCY),
    getSetting(SETTING_KEYS.TIME_FORMAT),
  ]);

  return {
    temperatureUnit: temperature === "celsius" ? "celsius" : "fahrenheit",
    currency: currency || "USD",
    timeFormat: timeFormat === "24h" ? "24h" : "12h",
  };
}
