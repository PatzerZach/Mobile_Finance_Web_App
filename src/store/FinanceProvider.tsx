import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { DEFAULT_META, DEFAULT_SETTINGS, EMPTY_APP_DATA } from "../constants";
import { calculateFinance } from "../lib/calculations";
import {
  clearAllData,
  deleteRecord,
  loadAppData,
  replaceAppData,
  saveRecord,
  saveSettings
} from "../lib/db";
import { nowIso } from "../lib/dates";
import type {
  AppData,
  BackupSchema,
  Bucket,
  Budget,
  DerivedFinance,
  Settings,
  Transaction
} from "../types";

type TransactionDraft = Omit<Transaction, "id" | "createdAt" | "updatedAt">;
type BucketDraft = Omit<Bucket, "id" | "createdAt" | "updatedAt">;
type BudgetDraft = Omit<Budget, "id" | "createdAt" | "updatedAt">;

interface FinanceContextValue {
  data: AppData;
  derived: DerivedFinance;
  loading: boolean;
  lastDeletedTransaction?: Transaction;
  addTransaction: (draft: TransactionDraft) => Promise<void>;
  updateTransaction: (id: string, patch: Partial<TransactionDraft>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  undoDeleteTransaction: () => Promise<void>;
  dismissUndo: () => void;
  addBucket: (draft: BucketDraft) => Promise<void>;
  updateBucket: (id: string, patch: Partial<BucketDraft>) => Promise<void>;
  deleteBucket: (id: string, archive: boolean) => Promise<void>;
  addBudget: (draft: BudgetDraft) => Promise<void>;
  updateBudget: (id: string, patch: Partial<BudgetDraft>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  importBackup: (backup: BackupSchema) => Promise<void>;
  clearLocalData: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>({
    ...EMPTY_APP_DATA,
    settings: { ...DEFAULT_SETTINGS },
    meta: { ...DEFAULT_META }
  });
  const [loading, setLoading] = useState(true);
  const [lastDeletedTransaction, setLastDeletedTransaction] = useState<Transaction | undefined>();
  const dataRef = useRef(data);

  dataRef.current = data;

  useEffect(() => {
    let mounted = true;
    loadAppData()
      .then((loaded) => {
        if (mounted) {
          setData(loaded);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const dark = data.settings.theme === "dark" || (data.settings.theme === "system" && prefersDark);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.querySelector("meta[name='theme-color']")?.setAttribute("content", dark ? "#020617" : "#047857");
    };

    applyTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [data.settings.theme]);

  const updateMeta = useCallback((meta: AppData["meta"]) => {
    setData((current) => ({ ...current, meta }));
  }, []);

  const addTransaction = useCallback(
    async (draft: TransactionDraft) => {
      const timestamp = nowIso();
      const transaction: Transaction = {
        ...draft,
        id: makeId(),
        amountCents: Math.abs(draft.amountCents),
        createdAt: timestamp,
        updatedAt: timestamp
      };

      setData((current) => ({
        ...current,
        transactions: sortTransactions([transaction, ...current.transactions])
      }));
      updateMeta(await saveRecord("transactions", transaction));
    },
    [updateMeta]
  );

  const updateTransaction = useCallback(
    async (id: string, patch: Partial<TransactionDraft>) => {
      const existing = dataRef.current.transactions.find((transaction) => transaction.id === id);

      if (!existing) {
        return;
      }

      const updated: Transaction = {
        ...existing,
        ...patch,
        amountCents: patch.amountCents === undefined ? existing.amountCents : Math.abs(patch.amountCents),
        updatedAt: nowIso()
      };

      setData((current) => {
        const transactions = current.transactions.map((transaction) => {
          if (transaction.id !== id) {
            return transaction;
          }
          return updated;
        });
        return { ...current, transactions: sortTransactions(transactions) };
      });

      updateMeta(await saveRecord("transactions", updated));
    },
    [updateMeta]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const deleted = dataRef.current.transactions.find((transaction) => transaction.id === id);

      if (!deleted) {
        return;
      }

      setData((current) => {
        return {
          ...current,
          transactions: current.transactions.filter((transaction) => transaction.id !== id)
        };
      });

      setLastDeletedTransaction(deleted);
      updateMeta(await deleteRecord("transactions", id));
    },
    [updateMeta]
  );

  const undoDeleteTransaction = useCallback(async () => {
    if (!lastDeletedTransaction) {
      return;
    }

    setData((current) => ({
      ...current,
      transactions: sortTransactions([lastDeletedTransaction, ...current.transactions])
    }));
    setLastDeletedTransaction(undefined);
    updateMeta(await saveRecord("transactions", lastDeletedTransaction));
  }, [lastDeletedTransaction, updateMeta]);

  const dismissUndo = useCallback(() => setLastDeletedTransaction(undefined), []);

  const addBucket = useCallback(
    async (draft: BucketDraft) => {
      const timestamp = nowIso();
      const bucket: Bucket = {
        ...draft,
        id: makeId(),
        createdAt: timestamp,
        updatedAt: timestamp
      };

      setData((current) => ({ ...current, buckets: [...current.buckets, bucket] }));
      updateMeta(await saveRecord("buckets", bucket));
    },
    [updateMeta]
  );

  const updateBucket = useCallback(
    async (id: string, patch: Partial<BucketDraft>) => {
      const existing = dataRef.current.buckets.find((bucket) => bucket.id === id);

      if (!existing) {
        return;
      }

      const updated: Bucket = {
        ...existing,
        ...patch,
        updatedAt: nowIso()
      };

      setData((current) => {
        const buckets = current.buckets.map((bucket) => {
          if (bucket.id !== id) {
            return bucket;
          }
          return updated;
        });
        return { ...current, buckets };
      });

      updateMeta(await saveRecord("buckets", updated));
    },
    [updateMeta]
  );

  const deleteBucket = useCallback(
    async (id: string, archive: boolean) => {
      if (archive) {
        await updateBucket(id, { archived: true });
        return;
      }

      setData((current) => ({
        ...current,
        buckets: current.buckets.filter((bucket) => bucket.id !== id)
      }));
      updateMeta(await deleteRecord("buckets", id));
    },
    [updateBucket, updateMeta]
  );

  const addBudget = useCallback(
    async (draft: BudgetDraft) => {
      const timestamp = nowIso();
      const budget: Budget = {
        ...draft,
        id: makeId(),
        createdAt: timestamp,
        updatedAt: timestamp
      };

      setData((current) => ({ ...current, budgets: [...current.budgets, budget] }));
      updateMeta(await saveRecord("budgets", budget));
    },
    [updateMeta]
  );

  const updateBudget = useCallback(
    async (id: string, patch: Partial<BudgetDraft>) => {
      const existing = dataRef.current.budgets.find((budget) => budget.id === id);

      if (!existing) {
        return;
      }

      const updated: Budget = {
        ...existing,
        ...patch,
        updatedAt: nowIso()
      };

      setData((current) => {
        const budgets = current.budgets.map((budget) => {
          if (budget.id !== id) {
            return budget;
          }
          return updated;
        });
        return { ...current, budgets };
      });

      updateMeta(await saveRecord("budgets", updated));
    },
    [updateMeta]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      setData((current) => ({
        ...current,
        budgets: current.budgets.filter((budget) => budget.id !== id)
      }));
      updateMeta(await deleteRecord("budgets", id));
    },
    [updateMeta]
  );

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const settings = {
        ...dataRef.current.settings,
        ...patch
      };
      setData((current) => ({ ...current, settings }));
      updateMeta(await saveSettings(settings));
    },
    [updateMeta]
  );

  const importBackup = useCallback(
    async (backup: BackupSchema) => {
      const imported: AppData = {
        transactions: backup.transactions || [],
        buckets: backup.buckets || [],
        budgets: backup.budgets || [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...backup.settings,
          appLockEnabled: false
        },
        meta: { ...DEFAULT_META }
      };
      const meta = await replaceAppData(imported);
      setData({ ...imported, meta });
      updateMeta(meta);
    },
    [updateMeta]
  );

  const clearLocalData = useCallback(async () => {
    const meta = await clearAllData();
    setData({
      transactions: [],
      buckets: [],
      budgets: [],
      settings: { ...DEFAULT_SETTINGS },
      meta
    });
    setLastDeletedTransaction(undefined);
  }, []);

  const derived = useMemo(() => calculateFinance(data), [data]);

  const value = useMemo<FinanceContextValue>(
    () => ({
      data,
      derived,
      loading,
      lastDeletedTransaction,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      undoDeleteTransaction,
      dismissUndo,
      addBucket,
      updateBucket,
      deleteBucket,
      addBudget,
      updateBudget,
      deleteBudget,
      updateSettings,
      importBackup,
      clearLocalData
    }),
    [
      addBucket,
      addBudget,
      addTransaction,
      clearLocalData,
      data,
      deleteBucket,
      deleteBudget,
      deleteTransaction,
      derived,
      dismissUndo,
      importBackup,
      lastDeletedTransaction,
      loading,
      undoDeleteTransaction,
      updateBucket,
      updateBudget,
      updateSettings,
      updateTransaction
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error("useFinance must be used inside FinanceProvider");
  }
  return context;
}

function makeId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date));
}
