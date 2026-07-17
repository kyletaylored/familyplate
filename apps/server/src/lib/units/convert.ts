// Client-safe (no node imports) — pure conversion helpers used by the
// weather widget. Forecast.temperatureC is always stored/cached in
// Celsius (Open-Meteo's default) regardless of the household's display
// preference; the imperial/metric choice is purely a display-layer
// conversion, never re-fetched per unit.
export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}
