import { DEFAULT_META, DEFAULT_SETTINGS, SCHEMA_VERSION } from "../constants";
import type { AppData, AppMeta, Bucket, Budget, Settings, Transaction } from "../types";

const DB_NAME = "pocket-ledger-local";
const DB_VERSION = 1;

type RecordStoreName = "transactions" | "buckets" | "budgets";
type RecordValue = Transaction | Bucket | Budget;

const RECORD_STORES: RecordStoreName[] = ["transactions", "buckets", "budgets"];

let dbPromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of RECORD_STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: "id" });
        }
      }

      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "key" });
      }

      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta", { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAll<T>(storeName: RecordStoreName): Promise<T[]> {
  const db = await openDatabase();
  const transaction = db.transaction(storeName, "readonly");
  const store = transaction.objectStore(storeName);
  return requestToPromise<T[]>(store.getAll() as IDBRequest<T[]>);
}

async function getSingleton<T>(storeName: "settings" | "meta", key: string): Promise<T | undefined> {
  const db = await openDatabase();
  const transaction = db.transaction(storeName, "readonly");
  const store = transaction.objectStore(storeName);
  const record = await requestToPromise<{ key: string; value: T } | undefined>(store.get(key));
  return record?.value;
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function touchMeta(transaction: IDBTransaction): Promise<AppMeta> {
  const meta: AppMeta = {
    ...DEFAULT_META,
    lastSavedAt: new Date().toISOString()
  };
  transaction.objectStore("meta").put({ key: "meta", value: meta });
  return meta;
}

export async function loadAppData(): Promise<AppData> {
  const [transactions, buckets, budgets, settings, meta] = await Promise.all([
    getAll<Transaction>("transactions"),
    getAll<Bucket>("buckets"),
    getAll<Budget>("budgets"),
    getSingleton<Settings>("settings", "settings"),
    getSingleton<AppMeta>("meta", "meta")
  ]);

  return {
    transactions: transactions.sort((a, b) => b.date.localeCompare(a.date)),
    buckets: buckets.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    budgets,
    settings: { ...DEFAULT_SETTINGS, ...settings },
    meta: meta || DEFAULT_META
  };
}

export async function saveRecord(storeName: "transactions", record: Transaction): Promise<AppMeta>;
export async function saveRecord(storeName: "buckets", record: Bucket): Promise<AppMeta>;
export async function saveRecord(storeName: "budgets", record: Budget): Promise<AppMeta>;
export async function saveRecord(storeName: RecordStoreName, record: RecordValue): Promise<AppMeta> {
  const db = await openDatabase();
  const transaction = db.transaction([storeName, "meta"], "readwrite");
  transaction.objectStore(storeName).put(record);
  const meta = await touchMeta(transaction);
  await transactionDone(transaction);
  return meta;
}

export async function deleteRecord(storeName: RecordStoreName, id: string): Promise<AppMeta> {
  const db = await openDatabase();
  const transaction = db.transaction([storeName, "meta"], "readwrite");
  transaction.objectStore(storeName).delete(id);
  const meta = await touchMeta(transaction);
  await transactionDone(transaction);
  return meta;
}

export async function saveSettings(settings: Settings): Promise<AppMeta> {
  const db = await openDatabase();
  const transaction = db.transaction(["settings", "meta"], "readwrite");
  transaction.objectStore("settings").put({ key: "settings", value: settings });
  const meta = await touchMeta(transaction);
  await transactionDone(transaction);
  return meta;
}

export async function replaceAppData(data: AppData): Promise<AppMeta> {
  const db = await openDatabase();
  const transaction = db.transaction([...RECORD_STORES, "settings", "meta"], "readwrite");

  for (const storeName of RECORD_STORES) {
    transaction.objectStore(storeName).clear();
  }
  transaction.objectStore("settings").clear();

  for (const transactionRecord of data.transactions) {
    transaction.objectStore("transactions").put(transactionRecord);
  }
  for (const bucket of data.buckets) {
    transaction.objectStore("buckets").put(bucket);
  }
  for (const budget of data.budgets) {
    transaction.objectStore("budgets").put(budget);
  }

  transaction.objectStore("settings").put({
    key: "settings",
    value: {
      ...DEFAULT_SETTINGS,
      ...data.settings,
      passcodeHash: undefined,
      passcodeSalt: undefined,
      appLockEnabled: false
    }
  });

  const meta = await touchMeta(transaction);
  await transactionDone(transaction);
  return meta;
}

export async function clearAllData(): Promise<AppMeta> {
  const db = await openDatabase();
  const transaction = db.transaction([...RECORD_STORES, "settings", "meta"], "readwrite");

  for (const storeName of RECORD_STORES) {
    transaction.objectStore(storeName).clear();
  }

  transaction.objectStore("settings").put({ key: "settings", value: DEFAULT_SETTINGS });

  const meta: AppMeta = {
    schemaVersion: SCHEMA_VERSION,
    storageType: "IndexedDB",
    lastSavedAt: new Date().toISOString()
  };
  transaction.objectStore("meta").put({ key: "meta", value: meta });
  await transactionDone(transaction);
  return meta;
}
