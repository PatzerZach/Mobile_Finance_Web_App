import type { AppData, BackupSchema, Transaction } from "../types";
import { CATEGORIES } from "../constants";
import { formatCurrency } from "./money";

const categoryById = new Map(CATEGORIES.map((category) => [category.id, category.label]));

export function createBackup(data: AppData): BackupSchema {
  const { passcodeHash: _passcodeHash, passcodeSalt: _passcodeSalt, ...settings } = data.settings;
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: "Pocket Ledger",
    transactions: data.transactions,
    buckets: data.buckets,
    budgets: data.budgets,
    settings
  };
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  downloadBlob(filename, blob);
}

export function transactionsToCsv(transactions: Transaction[], bucketName: (bucketId?: string) => string): string {
  const headers = ["Date", "Type", "Amount", "Category", "Bucket", "To Bucket", "Note"];
  const rows = transactions.map((transaction) => [
    transaction.date,
    transaction.type,
    formatCurrency(transaction.amountCents),
    categoryById.get(transaction.categoryId) || transaction.categoryId,
    bucketName(transaction.bucketId),
    bucketName(transaction.toBucketId),
    transaction.note || ""
  ]);

  return [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8"
  });
  downloadBlob(filename, blob);
}

function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
