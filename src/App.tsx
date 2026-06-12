import { Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { BottomNav } from "./components/BottomNav";
import { LockGate } from "./components/LockGate";
import { TransactionModal } from "./components/TransactionModal";
import { useHashRoute } from "./hooks/useHashRoute";
import { formatCurrency } from "./lib/money";
import { BucketsPage } from "./pages/BucketsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StatisticsPage } from "./pages/StatisticsPage";
import { useFinance } from "./store/FinanceProvider";

const routeTitles: Record<string, string> = {
  "/": "Pocket Ledger",
  "/history": "History",
  "/buckets": "Buckets",
  "/stats": "Statistics",
  "/settings": "Settings"
};

export default function App() {
  const { route, navigate } = useHashRoute();
  const { derived, loading, lastDeletedTransaction, undoDeleteTransaction, dismissUndo } = useFinance();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  function renderPage() {
    if (route === "/history") {
      return <HistoryPage />;
    }
    if (route === "/buckets") {
      return <BucketsPage />;
    }
    if (route === "/stats") {
      return <StatisticsPage />;
    }
    if (route === "/settings") {
      return <SettingsPage />;
    }
    return <DashboardPage openQuickAdd={() => setQuickAddOpen(true)} />;
  }

  return (
    <LockGate>
      <div className="app-shell">
        <header className="app-header">
          <div>
            <span>{route === "/" ? "Local-first finance" : "Pocket Ledger"}</span>
            <h1>{routeTitles[route]}</h1>
          </div>
          <div className="header-balance">
            <span>Available</span>
            <strong>{loading ? "$0.00" : formatCurrency(derived.availableToSpendCents)}</strong>
          </div>
        </header>

        <main className="app-main">{loading ? <LoadingState /> : renderPage()}</main>

        <button className="fab" type="button" aria-label="Quick add transaction" onClick={() => setQuickAddOpen(true)}>
          <Plus size={26} />
        </button>

        {lastDeletedTransaction && (
          <div className="undo-toast" role="status">
            <span>Transaction deleted</span>
            <button type="button" onClick={undoDeleteTransaction}>
              <RotateCcw size={16} />
              Undo
            </button>
            <button type="button" aria-label="Dismiss" onClick={dismissUndo}>
              ×
            </button>
          </div>
        )}

        <BottomNav route={route} navigate={navigate} />
        <TransactionModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      </div>
    </LockGate>
  );
}

function LoadingState() {
  return (
    <div className="loading-state">
      <div />
      <span>Loading local ledger</span>
    </div>
  );
}
