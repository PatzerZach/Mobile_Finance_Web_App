import { CATEGORIES } from "../constants";
import type {
  AppData,
  CategoryTotal,
  DerivedBudget,
  DerivedBucket,
  DerivedFinance,
  MonthlySummary,
  TimePoint,
  Transaction
} from "../types";
import {
  currentMonthKey,
  formatMonthLabel,
  isOnOrAfter,
  monthKeyFromIso,
  startOfMonth,
  startOfToday,
  startOfWeek
} from "./dates";
import { toPercent } from "./money";

const categoryIds = new Set(CATEGORIES.map((category) => category.id));

export function calculateFinance(data: AppData): DerivedFinance {
  const sortedTransactions = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date));
  const currentMonth = currentMonthKey();
  const today = startOfToday();
  const week = startOfWeek();
  const month = startOfMonth();

  let incomeCents = 0;
  let expenseCents = 0;
  let spentTodayCents = 0;
  let spentWeekCents = 0;
  let spentMonthCents = 0;
  const bucketBalances = new Map(data.buckets.map((bucket) => [bucket.id, bucket.startingCents]));
  const bucketActivity = new Map(data.buckets.map((bucket) => [bucket.id, 0]));
  const categorySpending = new Map<string, number>();

  for (const transaction of sortedTransactions) {
    if (transaction.type === "income") {
      incomeCents += transaction.amountCents;
      if (transaction.bucketId) {
        addToMap(bucketBalances, transaction.bucketId, transaction.amountCents);
        addToMap(bucketActivity, transaction.bucketId, transaction.amountCents);
      }
    }

    if (transaction.type === "expense") {
      expenseCents += transaction.amountCents;

      if (isOnOrAfter(transaction.date, today)) {
        spentTodayCents += transaction.amountCents;
      }
      if (isOnOrAfter(transaction.date, week)) {
        spentWeekCents += transaction.amountCents;
      }
      if (isOnOrAfter(transaction.date, month)) {
        spentMonthCents += transaction.amountCents;
        addToMap(categorySpending, normalizeCategory(transaction.categoryId), transaction.amountCents);
      }
      if (transaction.bucketId) {
        addToMap(bucketBalances, transaction.bucketId, -transaction.amountCents);
        addToMap(bucketActivity, transaction.bucketId, transaction.amountCents);
      }
    }

    if (transaction.type === "bucket_deposit" && transaction.bucketId) {
      addToMap(bucketBalances, transaction.bucketId, transaction.amountCents);
      addToMap(bucketActivity, transaction.bucketId, transaction.amountCents);
    }

    if (transaction.type === "bucket_withdrawal" && transaction.bucketId) {
      addToMap(bucketBalances, transaction.bucketId, -transaction.amountCents);
      addToMap(bucketActivity, transaction.bucketId, transaction.amountCents);
    }

    if (transaction.type === "bucket_transfer" && transaction.bucketId && transaction.toBucketId) {
      addToMap(bucketBalances, transaction.bucketId, -transaction.amountCents);
      addToMap(bucketBalances, transaction.toBucketId, transaction.amountCents);
      addToMap(bucketActivity, transaction.bucketId, transaction.amountCents);
      addToMap(bucketActivity, transaction.toBucketId, transaction.amountCents);
    }
  }

  const buckets: DerivedBucket[] = data.buckets.map((bucket) => {
    const currentCents = bucketBalances.get(bucket.id) || 0;
    return {
      ...bucket,
      currentCents,
      activityCents: bucketActivity.get(bucket.id) || 0,
      progress: toPercent(currentCents, bucket.goalCents)
    };
  });

  const totalBucketedCents = buckets.reduce((total, bucket) => total + bucket.currentCents, 0);
  const checkingBalanceCents = data.settings.openingBalanceCents + incomeCents - expenseCents;
  const availableToSpendCents = checkingBalanceCents - totalBucketedCents;
  const budgets = calculateBudgets(data, categorySpending, currentMonth);

  return {
    checkingBalanceCents,
    availableToSpendCents,
    totalBucketedCents,
    netCashCents: checkingBalanceCents,
    spentTodayCents,
    spentWeekCents,
    spentMonthCents,
    buckets,
    budgets,
    recentTransactions: sortedTransactions.slice(0, 6),
    spendingByCategory: Array.from(categorySpending.entries())
      .map(([categoryId, amountCents]) => ({ categoryId, amountCents }))
      .sort((a, b) => b.amountCents - a.amountCents),
    cashFlowByMonth: calculateCashFlow(data),
    bucketGrowthByMonth: calculateBucketGrowth(data),
    monthlySummary: calculateMonthlySummary(sortedTransactions)
  };
}

function calculateBudgets(data: AppData, categorySpending: Map<string, number>, currentMonth: string): DerivedBudget[] {
  return data.budgets
    .filter((budget) => budget.month === currentMonth)
    .map((budget) => {
      const spentCents = categorySpending.get(budget.categoryId) || 0;
      const progress = toPercent(spentCents, budget.limitCents);
      const status: DerivedBudget["status"] = progress >= 100 ? "over" : progress >= 80 ? "warning" : "calm";
      return {
        ...budget,
        spentCents,
        remainingCents: budget.limitCents - spentCents,
        progress,
        status
      };
    })
    .sort((a, b) => b.progress - a.progress);
}

function calculateCashFlow(data: AppData): TimePoint[] {
  const byMonth = new Map<string, number>();
  const ordered = [...data.transactions].sort((a, b) => a.date.localeCompare(b.date));

  for (const transaction of ordered) {
    const key = monthKeyFromIso(transaction.date);
    if (transaction.type === "income") {
      addToMap(byMonth, key, transaction.amountCents);
    }
    if (transaction.type === "expense") {
      addToMap(byMonth, key, -transaction.amountCents);
    }
  }

  return Array.from(byMonth.entries())
    .slice(-6)
    .map(([month, valueCents]) => ({
      label: formatMonthLabel(month),
      valueCents
    }));
}

function calculateBucketGrowth(data: AppData): TimePoint[] {
  const byMonth = new Map<string, number>();
  const ordered = [...data.transactions].sort((a, b) => a.date.localeCompare(b.date));
  let running = data.buckets.reduce((total, bucket) => total + bucket.startingCents, 0);

  for (const transaction of ordered) {
    if (transaction.type === "bucket_deposit" || (transaction.type === "income" && transaction.bucketId)) {
      running += transaction.amountCents;
    }
    if (transaction.type === "bucket_withdrawal" || (transaction.type === "expense" && transaction.bucketId)) {
      running -= transaction.amountCents;
    }

    byMonth.set(monthKeyFromIso(transaction.date), running);
  }

  if (!byMonth.size) {
    return [];
  }

  return Array.from(byMonth.entries())
    .slice(-6)
    .map(([month, valueCents]) => ({
      label: formatMonthLabel(month),
      valueCents
    }));
}

function calculateMonthlySummary(transactions: Transaction[]): MonthlySummary {
  const month = currentMonthKey();
  const categoryCounts = new Map<string, number>();
  const expenses = transactions.filter((transaction) => transaction.type === "expense" && monthKeyFromIso(transaction.date) === month);
  const income = transactions.filter((transaction) => transaction.type === "income" && monthKeyFromIso(transaction.date) === month);
  const totalIncomeCents = income.reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const totalExpenseCents = expenses.reduce((sum, transaction) => sum + transaction.amountCents, 0);

  for (const expense of expenses) {
    addToMap(categoryCounts, normalizeCategory(expense.categoryId), 1);
  }

  const mostUsedCategoryId = Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    month,
    totalIncomeCents,
    totalExpenseCents,
    netCashFlowCents: totalIncomeCents - totalExpenseCents,
    savingsRate: totalIncomeCents > 0 ? Math.round(((totalIncomeCents - totalExpenseCents) / totalIncomeCents) * 100) : 0,
    largestExpense: expenses.sort((a, b) => b.amountCents - a.amountCents)[0],
    mostUsedCategoryId
  };
}

function normalizeCategory(categoryId: string): string {
  return categoryIds.has(categoryId) ? categoryId : "other";
}

function addToMap(map: Map<string, number>, key: string, amount: number): void {
  map.set(key, (map.get(key) || 0) + amount);
}
