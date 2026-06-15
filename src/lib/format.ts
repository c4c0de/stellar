// Display formatting helpers (India-first).

export function formatInr(value: number, opts: { compact?: boolean } = {}): string {
  if (!isFinite(value)) return "—";
  const rounded = Math.round(value);
  if (opts.compact && Math.abs(rounded) >= 100000) {
    // Indian lakh/crore shorthand.
    if (Math.abs(rounded) >= 10000000) return `₹${(rounded / 10000000).toFixed(2)} Cr`;
    return `₹${(rounded / 100000).toFixed(2)} L`;
  }
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function formatKwh(value: number): string {
  return `${Math.round(value).toLocaleString("en-IN")} kWh`;
}

export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatKw(value: number): string {
  return `${formatNumber(value, 2)} kW`;
}
