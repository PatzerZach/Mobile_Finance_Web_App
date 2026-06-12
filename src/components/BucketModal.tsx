import { FormEvent, useEffect, useState } from "react";
import { BUCKET_COLORS } from "../constants";
import { centsToInput, parseMoneyToCents } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Bucket } from "../types";
import { Field, Modal } from "./ui";

export function BucketModal({
  open,
  bucket,
  onClose
}: {
  open: boolean;
  bucket?: Bucket;
  onClose: () => void;
}) {
  const { addBucket, updateBucket } = useFinance();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [starting, setStarting] = useState("");
  const [color, setColor] = useState(BUCKET_COLORS[0]);

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(bucket?.name || "");
    setGoal(bucket ? centsToInput(bucket.goalCents) : "");
    setStarting(bucket ? centsToInput(bucket.startingCents) : "");
    setColor(bucket?.color || BUCKET_COLORS[0]);
  }, [bucket, open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }

    const payload = {
      name: name.trim(),
      goalCents: parseMoneyToCents(goal),
      startingCents: parseMoneyToCents(starting),
      color,
      archived: false
    };

    if (bucket) {
      await updateBucket(bucket.id, payload);
    } else {
      await addBucket(payload);
    }

    onClose();
  }

  return (
    <Modal title={bucket ? "Edit bucket" : "New bucket"} open={open} onClose={onClose}>
      <form className="stack-form" onSubmit={handleSubmit}>
        <Field label="Name">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Emergency fund" />
        </Field>
        <Field label="Goal amount">
          <input inputMode="decimal" value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="0.00" />
        </Field>
        <Field label="Current amount">
          <input
            inputMode="decimal"
            value={starting}
            onChange={(event) => setStarting(event.target.value)}
            placeholder="0.00"
          />
        </Field>
        <div className="swatches" aria-label="Bucket color">
          {BUCKET_COLORS.map((swatch) => (
            <button
              key={swatch}
              className={color === swatch ? "swatch active" : "swatch"}
              type="button"
              aria-label={`Color ${swatch}`}
              style={{ background: swatch }}
              onClick={() => setColor(swatch)}
            />
          ))}
        </div>
        <button className="primary-button" type="submit">
          {bucket ? "Save" : "Create"}
        </button>
      </form>
    </Modal>
  );
}
