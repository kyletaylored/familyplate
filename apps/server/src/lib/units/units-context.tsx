"use client";

import { createContext, useContext } from "react";

export interface UnitsPreferences {
  temperatureUnit: "fahrenheit" | "celsius";
  currency: string;
  timeFormat: "12h" | "24h";
}

// Matches DEFAULT_SETTINGS in lib/db/schema.ts — used only if a component
// somehow renders without a provider above it (shouldn't happen in
// practice, both (app) and (kiosk) layouts wrap their tree in one).
export const DEFAULT_UNITS: UnitsPreferences = {
  temperatureUnit: "fahrenheit",
  currency: "USD",
  timeFormat: "12h",
};

const UnitsContext = createContext<UnitsPreferences>(DEFAULT_UNITS);

export function UnitsProvider({
  value,
  children,
}: {
  value: UnitsPreferences;
  children: React.ReactNode;
}) {
  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>;
}

export function useUnits(): UnitsPreferences {
  return useContext(UnitsContext);
}
