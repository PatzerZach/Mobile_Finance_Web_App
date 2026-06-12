import { FormEvent, useEffect, useState } from "react";
import { dateInputToIso, todayInputValue } from "../lib/dates";
import { parseMoneyToCents } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { DerivedBucket, TransactionType } from "../types";
import { Field, Modal } from "./ui";

export function BucketMoveModal({
  open,
  mode,
  bucket,
  onClose
}: {
  open: boolean;
  mode: "deposit" | "withdraw" | "transfer";
  bucket?: DerivedBucket;
  onClose: () => void;
}) {
  const { data, addTransaction } = useFinance();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayInputValue());
  const [toBucketId, setToBucketId] = useState("");
  const [note, setNote] = useState("");
  const activeBuckets = data.buckets.filter((item) => !item.archived && item.id !== bucket?.id);

  useEffect(() => {
    if (!open) {
      return;
    }
    setAmount("");
    setDate(todayInputValue());
    setToBucketId("");
    setNote("");
  }, [open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!bucket) {
      return;
    }

    const amountCents = parseMoneyToCents(amount);
    if (amountCents <= 0) {
      return;
    }

    if (mode === "transfer" && !toBucketId) {
      return;
    }

    const typeByMode: Record<typeof mode, TransactionType> = {
      deposit: "bucket_deposit",
      withdraw: "bucket_withdrawal",
      transfer: "bucket_transfer"
    };

    await addTransaction({
      type: typeByMode[mode],
      amountCents,
      date: dateInputToIso(date),
      categoryId: "savings",
      bucketId: bucket.id,
      toBucketId: mode === "transfer" ? toBucketId : undefined,
      note: note.trim() || bucket.name
    });
    onClose();
  }

  const title = mode === "deposit" ? "Move in" : mode === "withdraw" ? "Move out" : "Transfer";

  return (
    <Modal title={title} open={open} onClose={onClose}>
      <form className="stack-form" onSubmit={handleSubmit}>
        <div className="readonly-line">
          <span>Bucket</span>
          <strong>{bucket?.name}</strong>
        </div>
        <Field label="Amount">
          <input inputMode="decimal" autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
        </Field>
        <Field label="Date">
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
        {mode === "transfer" && (
          <Field label="To bucket">
            <select value={toBucketId} onChange={(event) => setToBucketId(event.target.value)}>
              <option value="">Select bucket</option>
              {activeBuckets.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Note">
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional" />
        </Field>
        <button className="primary-button" type="submit">
          Save
        </button>
      </form>
    </Modal>
  );
}
