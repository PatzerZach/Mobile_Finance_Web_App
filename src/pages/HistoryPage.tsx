import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES } from "../constants";
import { downloadCsv, transactionsToCsv } from "../lib/exporters";
import { parseMoneyToCents } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Transaction, TransactionFilters } from "../types";
import { TransactionList } from "../components/TransactionList";
import { TransactionModal } from "../components/TransactionModal";
import { Field } from "../components/ui";

const defaultFilters: TransactionFilters = {
  search: "",
  from: "",
  to: "",
  categoryId: "",
  type: "",
  bucketId: "",
  minAmount: "",
  maxAmount: ""
};

export function HistoryPage() {
  const { data, deleteTransaction } = useFinance();
  const [filters, setFilters] = useState<TransactionFilters>(defaultFilters);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const bucketName = (bucketId?: string) => data.buckets.find((bucket) => bucket.id === bucketId)?.name || "";

  const filteredTransactions = useMemo(() => {
    const min = parseMoneyToCents(filters.minAmount);
    const max = parseMoneyToCents(filters.maxAmount);
    const search = filters.search.trim().toLowerCase();

    return data.transactions.filter((transaction) => {
      const dateKey = transaction.date.slice(0, 10);
      const text = `${transaction.note || ""} ${transaction.categoryId} ${bucketName(transaction.bucketId)}`.toLowerCase();

      if (search && !text.includes(search)) {
        return false;
      }
      if (filters.from && dateKey < filters.from) {
        return false;
      }
      if (filters.to && dateKey > filters.to) {
        return false;
      }
      if (filters.categoryId && transaction.categoryId !== filters.categoryId) {
        return false;
      }
      if (filters.type && transaction.type !== filters.type) {
        return false;
      }
      if (filters.bucketId && transaction.bucketId !== filters.bucketId && transaction.toBucketId !== filters.bucketId) {
        return false;
      }
      if (min && transaction.amountCents < min) {
        return false;
      }
      if (max && transaction.amountCents > max) {
        return false;
      }
      return true;
    });
  }, [data.transactions, filters, data.buckets]);

  function updateFilter(key: keyof TransactionFilters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function exportVisible() {
    downloadCsv(`pocket-ledger-transactions-${new Date().toISOString().slice(0, 10)}.csv`, transactionsToCsv(filteredTransactions, bucketName));
  }

  return (
    <div className="page-stack">
      <section className="section-block">
        <div className="section-heading">
          <h2>History</h2>
          <button className="text-button" type="button" onClick={exportVisible}>
            <Download size={16} />
            CSV
          </button>
        </div>

        <label className="search-field">
          <Search size={18} />
          <input value={filters.search} placeholder="Search" onChange={(event) => updateFilter("search", event.target.value)} />
        </label>

        <div className="filter-grid">
          <Field label="From">
            <input type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} />
          </Field>
          <Field label="To">
            <input type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} />
          </Field>
          <Field label="Category">
            <select value={filters.categoryId} onChange={(event) => updateFilter("categoryId", event.target.value)}>
              <option value="">All</option>
              {CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select value={filters.type} onChange={(event) => updateFilter("type", event.target.value)}>
              <option value="">All</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="bucket_deposit">Bucket deposit</option>
              <option value="bucket_withdrawal">Bucket withdrawal</option>
              <option value="bucket_transfer">Bucket transfer</option>
            </select>
          </Field>
          <Field label="Bucket">
            <select value={filters.bucketId} onChange={(event) => updateFilter("bucketId", event.target.value)}>
              <option value="">All</option>
              {data.buckets.map((bucket) => (
                <option key={bucket.id} value={bucket.id}>
                  {bucket.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Min amount">
            <input inputMode="decimal" value={filters.minAmount} onChange={(event) => updateFilter("minAmount", event.target.value)} />
          </Field>
          <Field label="Max amount">
            <input inputMode="decimal" value={filters.maxAmount} onChange={(event) => updateFilter("maxAmount", event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="section-block">
        <TransactionList
          transactions={filteredTransactions}
          buckets={data.buckets}
          onEdit={setEditingTransaction}
          onDelete={(transaction) => deleteTransaction(transaction.id)}
          emptyTitle="No matching transactions"
          emptyDetail="Filters can be cleared at the top of the page."
        />
      </section>

      <TransactionModal open={Boolean(editingTransaction)} transaction={editingTransaction} onClose={() => setEditingTransaction(undefined)} />
    </div>
  );
}
