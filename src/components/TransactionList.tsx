import { Pencil, Trash2 } from "lucide-react";
import { CATEGORIES } from "../constants";
import { formatShortDate } from "../lib/dates";
import { formatSignedCurrency } from "../lib/money";
import type { Bucket, Transaction } from "../types";
import { EmptyState } from "./ui";

const categoryById = new Map(CATEGORIES.map((category) => [category.id, category]));

export function TransactionList({
  transactions,
  buckets,
  onEdit,
  onDelete,
  emptyTitle = "No transactions yet",
  emptyDetail = "Your local ledger starts empty."
}: {
  transactions: Transaction[];
  buckets: Bucket[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  if (!transactions.length) {
    return <EmptyState title={emptyTitle} detail={emptyDetail} />;
  }

  const bucketById = new Map(buckets.map((bucket) => [bucket.id, bucket.name]));

  return (
    <div className="transaction-list">
      {transactions.map((transaction) => {
        const category = categoryById.get(transaction.categoryId) || categoryById.get("other")!;
        const amountDisplay = getAmountDisplay(transaction);
        const bucketName = transaction.bucketId ? bucketById.get(transaction.bucketId) : undefined;
        const toBucketName = transaction.toBucketId ? bucketById.get(transaction.toBucketId) : undefined;

        return (
          <article className="transaction-row" key={transaction.id}>
            <div className="category-dot" style={{ background: category.color }} aria-hidden="true" />
            <div className="transaction-main">
              <strong>{transaction.note || transactionLabel(transaction.type)}</strong>
              <span>
                {formatShortDate(transaction.date)} · {category.label}
                {bucketName ? ` · ${bucketName}` : ""}
                {toBucketName ? ` → ${toBucketName}` : ""}
              </span>
            </div>
            <div className="transaction-side">
              <strong className={amountDisplay.className}>{amountDisplay.text}</strong>
              <div className="row-actions">
                <button className="icon-button small" type="button" aria-label="Edit transaction" onClick={() => onEdit(transaction)}>
                  <Pencil size={16} />
                </button>
                <button className="icon-button small danger" type="button" aria-label="Delete transaction" onClick={() => onDelete(transaction)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function getAmountDisplay(transaction: Transaction): { text: string; className: string } {
  if (transaction.type === "income") {
    return { text: formatSignedCurrency(transaction.amountCents), className: "positive" };
  }
  if (transaction.type === "expense") {
    return { text: formatSignedCurrency(-transaction.amountCents), className: "negative" };
  }
  if (transaction.type === "bucket_deposit") {
    return { text: `Bucket +${formatSignedCurrency(transaction.amountCents).replace("+", "")}`, className: "positive" };
  }
  if (transaction.type === "bucket_withdrawal") {
    return { text: `Bucket -${formatSignedCurrency(transaction.amountCents).replace("+", "")}`, className: "negative" };
  }
  return { text: `Move ${formatSignedCurrency(transaction.amountCents).replace("+", "")}`, className: "" };
}

function transactionLabel(type: Transaction["type"]): string {
  if (type === "bucket_deposit") {
    return "Bucket deposit";
  }
  if (type === "bucket_withdrawal") {
    return "Bucket withdrawal";
  }
  if (type === "bucket_transfer") {
    return "Bucket transfer";
  }
  return type === "income" ? "Income" : "Expense";
}
