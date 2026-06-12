import { Plus, Target, WalletCards } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES } from "../constants";
import { formatMonthLabel } from "../lib/dates";
import { formatCurrency } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Budget, Transaction } from "../types";
import { BudgetModal } from "../components/BudgetModal";
import { TransactionList } from "../components/TransactionList";
import { TransactionModal } from "../components/TransactionModal";
import { EmptyState, ProgressBar } from "../components/ui";

const categoryById = new Map(CATEGORIES.map((category) => [category.id, category]));

export function DashboardPage({ openQuickAdd }: { openQuickAdd: () => void }) {
  const { data, derived, deleteTransaction, deleteBudget } = useFinance();
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | undefined>();
  const activeBuckets = useMemo(() => derived.buckets.filter((bucket) => !bucket.archived), [derived.buckets]);

  function editBudget(budget: Budget) {
    setEditingBudget(budget);
    setBudgetModalOpen(true);
  }

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div>
          <span>Checking Balance</span>
          <strong>{formatCurrency(derived.checkingBalanceCents)}</strong>
        </div>
        <div className="hero-grid">
          <Metric label="Available To Spend" value={derived.availableToSpendCents} />
          <Metric label="Total Bucketed" value={derived.totalBucketedCents} />
          <Metric label="Net Cash" value={derived.netCashCents} />
        </div>
      </section>

      <section className="summary-grid">
        <MetricCard label="Today" value={derived.spentTodayCents} />
        <MetricCard label="This Week" value={derived.spentWeekCents} />
        <MetricCard label="This Month" value={derived.spentMonthCents} />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Recent</h2>
        </div>
        <TransactionList
          transactions={derived.recentTransactions}
          buckets={data.buckets}
          onEdit={setEditingTransaction}
          onDelete={(transaction) => deleteTransaction(transaction.id)}
        />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Budgets</h2>
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setEditingBudget(undefined);
              setBudgetModalOpen(true);
            }}
          >
            <Plus size={16} />
            Budget
          </button>
        </div>
        {derived.budgets.length ? (
          <div className="budget-stack">
            {derived.budgets.map((budget) => {
              const category = categoryById.get(budget.categoryId) || categoryById.get("other")!;
              return (
                <article className="budget-card" key={budget.id}>
                  <button className="budget-main" type="button" onClick={() => editBudget(budget)}>
                    <span className="category-dot" style={{ background: category.color }} />
                    <div>
                      <strong>{category.label}</strong>
                      <span>{formatCurrency(Math.max(budget.remainingCents, 0))} left</span>
                    </div>
                    <span>{budget.progress}%</span>
                  </button>
                  <ProgressBar value={budget.progress} tone={budget.status === "over" ? "rose" : budget.status === "warning" ? "amber" : "emerald"} />
                  <button className="link-danger" type="button" onClick={() => deleteBudget(budget.id)}>
                    Delete
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState title="No monthly budgets" detail={`Create limits for ${formatMonthLabel(derived.monthlySummary.month)}.`} />
        )}
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Buckets</h2>
          <WalletCards size={18} />
        </div>
        {activeBuckets.length ? (
          <div className="bucket-carousel">
            {activeBuckets.map((bucket) => (
              <article className="bucket-mini" key={bucket.id}>
                <div className="bucket-icon" style={{ background: bucket.color }}>
                  <Target size={18} />
                </div>
                <strong>{bucket.name}</strong>
                <span>
                  {formatCurrency(bucket.currentCents)} / {formatCurrency(bucket.goalCents)}
                </span>
                <ProgressBar value={bucket.progress} tone="cyan" />
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No buckets yet" detail="Savings goals appear here after you create them." />
        )}
      </section>

      <TransactionModal open={Boolean(editingTransaction)} transaction={editingTransaction} onClose={() => setEditingTransaction(undefined)} />
      <BudgetModal
        open={budgetModalOpen}
        budget={editingBudget}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(undefined);
        }}
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{formatCurrency(value)}</strong>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{formatCurrency(value)}</strong>
    </article>
  );
}
