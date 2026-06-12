export function parseMoneyToCents(value: string | number): number {
  if (typeof value === "number") {
    return Math.round(value * 100);
  }

  const normalized = value.replace(/[$,\s]/g, "");
  if (!normalized) {
    return 0;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.round(parsed * 100);
}

export function formatCurrency(cents: number, options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(cents) >= 10000000 ? 0 : 2,
    ...options
  }).format(cents / 100);
}

export function formatSignedCurrency(cents: number): string {
  if (cents === 0) {
    return formatCurrency(0);
  }

  const prefix = cents > 0 ? "+" : "-";
  return `${prefix}${formatCurrency(Math.abs(cents))}`;
}

export function centsToInput(cents: number): string {
  if (!cents) {
    return "";
  }

  return (cents / 100).toFixed(2);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function toPercent(value: number, total: number): number {
  if (total <= 0) {
    return value > 0 ? 100 : 0;
  }

  return clamp(Math.round((value / total) * 100), 0, 999);
}
