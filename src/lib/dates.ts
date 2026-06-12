const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric"
});

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric"
});

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayInputValue(): string {
  return toDateInputValue(new Date().toISOString());
}

export function toDateInputValue(iso: string): string {
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateInputToIso(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12).toISOString();
}

export function formatShortDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return monthFormatter.format(new Date(year, month - 1, 1));
}

export function monthKeyFromIso(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

export function currentMonthKey(): string {
  return monthKeyFromIso(new Date().toISOString());
}

export function startOfToday(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export function startOfWeek(): Date {
  const date = startOfToday();
  date.setDate(date.getDate() - date.getDay());
  return date;
}

export function startOfMonth(): Date {
  const date = startOfToday();
  date.setDate(1);
  return date;
}

export function isOnOrAfter(iso: string, date: Date): boolean {
  return new Date(iso).getTime() >= date.getTime();
}

export function dateRangeKey(iso: string): string {
  return toDateInputValue(iso);
}
