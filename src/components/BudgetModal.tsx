import { FormEvent, useEffect, useState } from "react";
import { CATEGORIES } from "../constants";
import { currentMonthKey } from "../lib/dates";
import { centsToInput, parseMoneyToCents } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Budget } from "../types";
import { Field, Modal } from "./ui";

export function BudgetModal({
  open,
  budget,
  onClose
}: {
  open: boolean;
  budget?: Budget;
  onClose: () => void;
}) {
  const { addBudget, updateBudget } = useFinance();
  const [categoryId, setCategoryId] = useState("food");
  const [month, setMonth] = useState(currentMonthKey());
  const [limit, setLimit] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }
    setCategoryId(budget?.categoryId || "food");
    setMonth(budget?.month || currentMonthKey());
    setLimit(budget ? centsToInput(budget.limitCents) : "");
  }, [budget, open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const payload = {
      categoryId,
      month,
      limitCents: parseMoneyToCents(limit)
    };

    if (budget) {
      await updateBudget(budget.id, payload);
    } else {
      await addBudget(payload);
    }

    onClose();
  }

  return (
    <Modal title={budget ? "Edit budget" : "New budget"} open={open} onClose={onClose}>
      <form className="stack-form" onSubmit={handleSubmit}>
        <Field label="Category">
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            {CATEGORIES.filter((category) => category.id !== "income").map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Month">
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        </Field>
        <Field label="Limit">
          <input inputMode="decimal" value={limit} onChange={(event) => setLimit(event.target.value)} placeholder="0.00" />
        </Field>
        <button className="primary-button" type="submit">
          {budget ? "Save" : "Create"}
        </button>
      </form>
    </Modal>
  );
}
