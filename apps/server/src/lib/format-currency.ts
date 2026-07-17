const pointsFormatter = new Intl.NumberFormat();

// One formatter per currency code, built lazily — cheaper than constructing
// a new Intl.NumberFormat on every call, and there's only ever a handful of
// currencies in practice (one household setting, rarely changed).
const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: string): Intl.NumberFormat {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(undefined, { style: "currency", currency });
    currencyFormatters.set(currency, formatter);
  }
  return formatter;
}

// currency defaults to "USD" for callers that haven't threaded the
// household's unit_currency setting through yet — see useUnits() /
// lib/units/units-context.tsx for the actual configured value.
export function formatCents(cents: number, currency = "USD"): string {
  return getCurrencyFormatter(currency).format(cents / 100);
}

export function formatPoints(points: number): string {
  return pointsFormatter.format(points);
}

// Just the symbol ("$", "€", "£", ...) for input-field prefix adornments —
// formatCents() already includes it inline, but a bare amount input needs
// it as a separate, non-editable prefix rather than baked into the value.
export function currencySymbol(currency = "USD"): string {
  const part = getCurrencyFormatter(currency).formatToParts(0).find((p) => p.type === "currency");
  return part?.value ?? currency;
}
