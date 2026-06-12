export type TransactionType =
  | "income"
  | "expense"
  | "bucket_deposit"
  | "bucket_withdrawal"
  | "bucket_transfer";

export type ThemePreference = "system" | "light" | "dark";

export interface Category {
  id: string;
  label: string;
  color: string;
  tone: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number;
  date: string;
  categoryId: string;
  bucketId?: string;
  toBucketId?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Bucket {
  id: string;
  name: string;
  goalCents: number;
  startingCents: number;
  color: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string;
  limitCents: number;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  theme: ThemePreference;
  openingBalanceCents: number;
  appLockEnabled: boolean;
  passcodeHash?: string;
  passcodeSalt?: string;
}

export interface AppMeta {
  schemaVersion: number;
  storageType: "IndexedDB";
  lastSavedAt?: string;
}

export interface AppData {
  transactions: Transaction[];
  buckets: Bucket[];
  budgets: Budget[];
  settings: Settings;
  meta: AppMeta;
}

export interface DerivedBucket extends Bucket {
  currentCents: number;
  progress: number;
  activityCents: number;
}

export interface DerivedBudget extends Budget {
  spentCents: number;
  remainingCents: number;
  progress: number;
  status: "calm" | "warning" | "over";
}

export interface CategoryTotal {
  categoryId: string;
  amountCents: number;
}

export interface TimePoint {
  label: string;
  valueCents: number;
}

export interface MonthlySummary {
  month: string;
  totalIncomeCents: number;
  totalExpenseCents: number;
  netCashFlowCents: number;
  savingsRate: number;
  largestExpense?: Transaction;
  mostUsedCategoryId?: string;
}

export interface DerivedFinance {
  checkingBalanceCents: number;
  availableToSpendCents: number;
  totalBucketedCents: number;
  netCashCents: number;
  spentTodayCents: number;
  spentWeekCents: number;
  spentMonthCents: number;
  buckets: DerivedBucket[];
  budgets: DerivedBudget[];
  recentTransactions: Transaction[];
  spendingByCategory: CategoryTotal[];
  cashFlowByMonth: TimePoint[];
  bucketGrowthByMonth: TimePoint[];
  monthlySummary: MonthlySummary;
}

export interface TransactionFilters {
  search: string;
  from: string;
  to: string;
  categoryId: string;
  type: string;
  bucketId: string;
  minAmount: string;
  maxAmount: string;
}

export interface BackupSchema {
  schemaVersion: 1;
  exportedAt: string;
  app: "Pocket Ledger";
  transactions: Transaction[];
  buckets: Bucket[];
  budgets: Budget[];
  settings: Omit<Settings, "passcodeHash" | "passcodeSalt">;
}
