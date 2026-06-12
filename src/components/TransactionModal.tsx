import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowDownCircle, ArrowRightLeft, ArrowUpCircle, WalletCards } from "lucide-react";
import { CATEGORIES, EXPENSE_PRESET_IDS } from "../constants";
import { dateInputToIso, todayInputValue, toDateInputValue } from "../lib/dates";
import { centsToInput, parseMoneyToCents } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Transaction, TransactionType } from "../types";
import { Field, Modal } from "./ui";

const editableTypes: { value: TransactionType; label: string; icon: typeof ArrowDownCircle }[] = [
  { value: "expense", label: "Expense", icon: ArrowDownCircle },
  { value: "income", label: "Income", icon: ArrowUpCircle },
  { value: "bucket_deposit", label: "To Bucket", icon: WalletCards },
  { value: "bucket_withdrawal", label: "From Bucket", icon: WalletCards },
  { value: "bucket_transfer", label: "Transfer", icon: ArrowRightLeft }
];

export function TransactionModal({
  open,
  transaction,
  initialType = "expense",
  onClose
}: {
  open: boolean;
  transaction?: Transaction;
  initialType?: TransactionType;
  onClose: () => void;
}) {
  const { data, addTransaction, updateTransaction } = useFinance();
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayInputValue());
  const [categoryId, setCategoryId] = useState("other");
  const [bucketId, setBucketId] = useState("");
  const [toBucketId, setToBucketId] = useState("");
  const [note, setNote] = useState("");
  const activeBuckets = data.buckets.filter((bucket) => !bucket.archived);

  useEffect(() => {
    if (!open) {
      return;
    }

    setType(transaction?.type || initialType);
    setAmount(transaction ? centsToInput(transaction.amountCents) : "");
    setDate(transaction ? toDateInputValue(transaction.date) : todayInputValue());
    setCategoryId(transaction?.categoryId || (initialType === "income" ? "income" : "other"));
    setBucketId(transaction?.bucketId || "");
    setToBucketId(transaction?.toBucketId || "");
    setNote(transaction?.note || "");
    requestAnimationFrame(() => amountRef.current?.focus());
  }, [initialType, open, transaction]);

  useEffect(() => {
    if (type === "income") {
      setCategoryId("income");
    }
    if (type.startsWith("bucket")) {
      setCategoryId("savings");
    }
  }, [type]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const amountCents = parseMoneyToCents(amount);

    if (amountCents <= 0) {
      amountRef.current?.focus();
      return;
    }

    if (type.startsWith("bucket") && !bucketId) {
      return;
    }

    if (type === "bucket_transfer" && (!toBucketId || toBucketId === bucketId)) {
      return;
    }

    const payload = {
      type,
      amountCents,
      date: dateInputToIso(date),
      categoryId,
      bucketId: bucketId || undefined,
      toBucketId: type === "bucket_transfer" ? toBucketId || undefined : undefined,
      note: note.trim() || undefined
    };

    if (transaction) {
      await updateTransaction(transaction.id, payload);
    } else {
      await addTransaction(payload);
    }

    onClose();
  }

  return (
    <Modal title={transaction ? "Edit transaction" : "Quick add"} open={open} onClose={onClose}>
      <form className="stack-form" onSubmit={handleSubmit}>
        <Field label="Amount">
          <input
            ref={amountRef}
            className="amount-input"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </Field>

        <div className="segmented five">
          {editableTypes.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.value}
                type="button"
                className={type === item.value ? "active" : ""}
                aria-label={item.label}
                onClick={() => setType(item.value)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <Field label="Date">
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>

        {!type.startsWith("bucket") && (
          <>
            <div className="preset-grid" aria-label="Category presets">
              {EXPENSE_PRESET_IDS.map((id) => {
                const category = CATEGORIES.find((item) => item.id === id)!;
                return (
                  <button
                    key={id}
                    className={categoryId === id ? "preset active" : "preset"}
                    type="button"
                    onClick={() => setCategoryId(id)}
                  >
                    <span style={{ background: category.color }} />
                    {category.label}
                  </button>
                );
              })}
            </div>
            <Field label="Category">
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                {CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}

        {(type !== "income" || activeBuckets.length > 0) && (
          <Field label={type === "bucket_transfer" ? "From bucket" : "Bucket"}>
            <select value={bucketId} onChange={(event) => setBucketId(event.target.value)}>
              <option value="">{type.startsWith("bucket") ? "Select bucket" : "None"}</option>
              {activeBuckets.map((bucket) => (
                <option key={bucket.id} value={bucket.id}>
                  {bucket.name}
                </option>
              ))}
            </select>
          </Field>
        )}

        {type === "bucket_transfer" && (
          <Field label="To bucket">
            <select value={toBucketId} onChange={(event) => setToBucketId(event.target.value)}>
              <option value="">Select bucket</option>
              {activeBuckets
                .filter((bucket) => bucket.id !== bucketId)
                .map((bucket) => (
                  <option key={bucket.id} value={bucket.id}>
                    {bucket.name}
                  </option>
                ))}
            </select>
          </Field>
        )}

        <Field label="Note">
          <input value={note} placeholder="Optional" onChange={(event) => setNote(event.target.value)} />
        </Field>

        <button className="primary-button" type="submit">
          {transaction ? "Save" : "Add"}
        </button>
      </form>
    </Modal>
  );
}
