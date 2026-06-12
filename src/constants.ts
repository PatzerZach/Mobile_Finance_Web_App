import type { AppData, Category, Settings } from "./types";

export const SCHEMA_VERSION = 1;

export const CATEGORIES: Category[] = [
  { id: "gas", label: "Gas", color: "#0f766e", tone: "teal" },
  { id: "food", label: "Food", color: "#ea580c", tone: "orange" },
  { id: "coffee", label: "Coffee", color: "#854d0e", tone: "amber" },
  { id: "shopping", label: "Shopping", color: "#7c3aed", tone: "violet" },
  { id: "bills", label: "Bills", color: "#dc2626", tone: "red" },
  { id: "entertainment", label: "Entertainment", color: "#2563eb", tone: "blue" },
  { id: "fitness", label: "Fitness", color: "#16a34a", tone: "green" },
  { id: "school", label: "School", color: "#0891b2", tone: "cyan" },
  { id: "travel", label: "Travel", color: "#db2777", tone: "pink" },
  { id: "income", label: "Income", color: "#047857", tone: "emerald" },
  { id: "savings", label: "Savings", color: "#4f46e5", tone: "indigo" },
  { id: "other", label: "Other", color: "#64748b", tone: "slate" }
];

export const EXPENSE_PRESET_IDS = [
  "gas",
  "food",
  "coffee",
  "shopping",
  "bills",
  "entertainment",
  "fitness",
  "school",
  "travel",
  "other"
];

export const BUCKET_COLORS = [
  "#047857",
  "#0891b2",
  "#4f46e5",
  "#db2777",
  "#ea580c",
  "#16a34a",
  "#7c3aed"
];

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  openingBalanceCents: 0,
  appLockEnabled: false
};

export const DEFAULT_META = {
  schemaVersion: SCHEMA_VERSION,
  storageType: "IndexedDB" as const
};

export const EMPTY_APP_DATA: AppData = {
  transactions: [],
  buckets: [],
  budgets: [],
  settings: DEFAULT_SETTINGS,
  meta: DEFAULT_META
};

export const ROUTES = [
  { path: "/", label: "Home" },
  { path: "/history", label: "History" },
  { path: "/buckets", label: "Buckets" },
  { path: "/stats", label: "Stats" },
  { path: "/settings", label: "Settings" }
];
