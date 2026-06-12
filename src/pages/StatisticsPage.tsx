import { TrendingDown, TrendingUp } from "lucide-react";
import { CATEGORIES } from "../constants";
import { formatCurrency, formatSignedCurrency } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { CategoryTotal, TimePoint } from "../types";
import { EmptyState } from "../components/ui";

const categoryById = new Map(CATEGORIES.map((category) => [category.id, category]));

export function StatisticsPage() {
  const { derived } = useFinance();
  const summary = derived.monthlySummary;

  return (
    <div className="page-stack">
      <section className="section-block">
        <div className="section-heading">
          <h2>Monthly Summary</h2>
          {summary.netCashFlowCents >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
        </div>
        <div className="stats-grid">
          <Stat label="Income" value={formatCurrency(summary.totalIncomeCents)} />
          <Stat label="Expenses" value={formatCurrency(summary.totalExpenseCents)} />
          <Stat label="Cash Flow" value={formatSignedCurrency(summary.netCashFlowCents)} />
          <Stat label="Savings Rate" value={`${summary.savingsRate}%`} />
          <Stat label="Largest Expense" value={summary.largestExpense ? formatCurrency(summary.largestExpense.amountCents) : "$0.00"} />
          <Stat
            label="Top Category"
            value={summary.mostUsedCategoryId ? categoryById.get(summary.mostUsedCategoryId)?.label || "Other" : "None"}
          />
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Spending</h2>
        </div>
        <CategoryBars data={derived.spendingByCategory} />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Income vs Expenses</h2>
        </div>
        <DuoBars income={summary.totalIncomeCents} expense={summary.totalExpenseCents} />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Net Cash Flow</h2>
        </div>
        <LineChart points={derived.cashFlowByMonth} />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Bucket Growth</h2>
        </div>
        <LineChart points={derived.bucketGrowthByMonth} />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function CategoryBars({ data }: { data: CategoryTotal[] }) {
  if (!data.length) {
    return <EmptyState title="No monthly spending" detail="Expense categories appear after you add transactions." />;
  }

  const max = Math.max(...data.map((item) => item.amountCents));

  return (
    <div className="chart-list">
      {data.slice(0, 8).map((item) => {
        const category = categoryById.get(item.categoryId) || categoryById.get("other")!;
        return (
          <div className="chart-row" key={item.categoryId}>
            <div>
              <span className="category-dot" style={{ background: category.color }} />
              <strong>{category.label}</strong>
            </div>
            <span>{formatCurrency(item.amountCents)}</span>
            <div className="bar-track">
              <span style={{ width: `${Math.max((item.amountCents / max) * 100, 4)}%`, background: category.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DuoBars({ income, expense }: { income: number; expense: number }) {
  const max = Math.max(income, expense, 1);
  return (
    <div className="duo-bars">
      <div>
        <span>Income</span>
        <strong>{formatCurrency(income)}</strong>
        <div className="bar-track">
          <span className="income-bar" style={{ width: `${(income / max) * 100}%` }} />
        </div>
      </div>
      <div>
        <span>Expenses</span>
        <strong>{formatCurrency(expense)}</strong>
        <div className="bar-track">
          <span className="expense-bar" style={{ width: `${(expense / max) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

function LineChart({ points }: { points: TimePoint[] }) {
  if (!points.length) {
    return <EmptyState title="No chart data" detail="Trends appear after transactions are recorded." />;
  }

  const min = Math.min(...points.map((point) => point.valueCents), 0);
  const max = Math.max(...points.map((point) => point.valueCents), 1);
  const range = max - min || 1;
  const width = 320;
  const height = 160;
  const padding = 20;
  const coordinates = points.map((point, index) => {
    const x = padding + (index / Math.max(points.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - ((point.valueCents - min) / range) * (height - padding * 2);
    return { x, y, point };
  });
  const path = coordinates.map((coordinate, index) => `${index === 0 ? "M" : "L"} ${coordinate.x} ${coordinate.y}`).join(" ");

  return (
    <div className="line-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Trend chart">
        <path d={path} fill="none" stroke="#0891b2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        {coordinates.map((coordinate) => (
          <circle key={coordinate.point.label} cx={coordinate.x} cy={coordinate.y} r="5" fill="#047857" />
        ))}
      </svg>
      <div className="chart-labels">
        {points.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}
