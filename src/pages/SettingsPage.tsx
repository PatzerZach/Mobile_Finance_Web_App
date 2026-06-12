import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { Database, Download, FileJson, LockKeyhole, Moon, Sun, Trash2, Upload } from "lucide-react";
import { createBackup, downloadCsv, downloadJson, transactionsToCsv } from "../lib/exporters";
import { centsToInput, parseMoneyToCents } from "../lib/money";
import { hashPasscode, verifyPasscode } from "../lib/passcode";
import { useFinance } from "../store/FinanceProvider";
import type { BackupSchema, ThemePreference } from "../types";
import { Field } from "../components/ui";

export function SettingsPage() {
  const { data, updateSettings, importBackup, clearLocalData } = useFinance();
  const [openingBalance, setOpeningBalance] = useState(centsToInput(data.settings.openingBalanceCents));
  const [newPin, setNewPin] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [pinMessage, setPinMessage] = useState("");
  const bucketName = (bucketId?: string) => data.buckets.find((bucket) => bucket.id === bucketId)?.name || "";
  const statusRows = useMemo(
    () => [
      ["Total transactions", String(data.transactions.length)],
      ["Total buckets", String(data.buckets.filter((bucket) => !bucket.archived).length)],
      ["Last successful save", data.meta.lastSavedAt ? new Date(data.meta.lastSavedAt).toLocaleString() : "Not saved yet"],
      ["Storage type", data.meta.storageType]
    ],
    [data.buckets, data.meta.lastSavedAt, data.meta.storageType, data.transactions.length]
  );

  async function saveOpeningBalance(event: FormEvent) {
    event.preventDefault();
    await updateSettings({ openingBalanceCents: parseMoneyToCents(openingBalance) });
  }

  async function savePin(event: FormEvent) {
    event.preventDefault();
    if (newPin.length < 4) {
      setPinMessage("Use at least 4 digits");
      return;
    }

    const { hash, salt } = await hashPasscode(newPin);
    await updateSettings({
      appLockEnabled: true,
      passcodeHash: hash,
      passcodeSalt: salt
    });
    setNewPin("");
    setPinMessage("Lock enabled");
  }

  async function disablePin() {
    if (!data.settings.passcodeHash || !data.settings.passcodeSalt) {
      await updateSettings({ appLockEnabled: false, passcodeHash: undefined, passcodeSalt: undefined });
      return;
    }

    const valid = await verifyPasscode(currentPin, data.settings.passcodeHash, data.settings.passcodeSalt);
    if (!valid) {
      setPinMessage("Current PIN did not match");
      return;
    }

    await updateSettings({ appLockEnabled: false, passcodeHash: undefined, passcodeSalt: undefined });
    setCurrentPin("");
    setPinMessage("Lock disabled");
  }

  function exportBackup() {
    downloadJson(`pocket-ledger-backup-${new Date().toISOString().slice(0, 10)}.json`, createBackup(data));
  }

  function exportCsv() {
    downloadCsv(`pocket-ledger-transactions-${new Date().toISOString().slice(0, 10)}.csv`, transactionsToCsv(data.transactions, bucketName));
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    const text = await file.text();
    const backup = JSON.parse(text) as BackupSchema;
    if (backup.app !== "Pocket Ledger" || backup.schemaVersion !== 1) {
      window.alert("This backup file is not compatible.");
      return;
    }

    if (!window.confirm("Import this backup and replace the local ledger on this device?")) {
      return;
    }

    await importBackup(backup);
  }

  async function clearData() {
    if (window.confirm("Clear all local Pocket Ledger data on this device?")) {
      await clearLocalData();
      setOpeningBalance("");
    }
  }

  return (
    <div className="page-stack">
      <section className="section-block">
        <div className="section-heading">
          <h2>Appearance</h2>
          {data.settings.theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
        </div>
        <div className="segmented">
          {(["system", "light", "dark"] as ThemePreference[]).map((theme) => (
            <button
              key={theme}
              className={data.settings.theme === theme ? "active" : ""}
              type="button"
              onClick={() => updateSettings({ theme })}
            >
              {theme}
            </button>
          ))}
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Balance</h2>
        </div>
        <form className="inline-form" onSubmit={saveOpeningBalance}>
          <Field label="Opening checking balance">
            <input inputMode="decimal" value={openingBalance} onChange={(event) => setOpeningBalance(event.target.value)} placeholder="0.00" />
          </Field>
          <button className="primary-button" type="submit">
            Save
          </button>
        </form>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>App Lock</h2>
          <LockKeyhole size={18} />
        </div>
        <form className="inline-form" onSubmit={savePin}>
          <Field label="New PIN">
            <input
              inputMode="numeric"
              value={newPin}
              maxLength={12}
              onChange={(event) => setNewPin(event.target.value.replace(/\D/g, ""))}
              placeholder="4+ digits"
            />
          </Field>
          <button className="primary-button" type="submit">
            Enable
          </button>
        </form>
        {data.settings.appLockEnabled && (
          <div className="inline-form">
            <Field label="Current PIN">
              <input
                inputMode="numeric"
                value={currentPin}
                maxLength={12}
                onChange={(event) => setCurrentPin(event.target.value.replace(/\D/g, ""))}
              />
            </Field>
            <button className="secondary-button" type="button" onClick={disablePin}>
              Disable
            </button>
          </div>
        )}
        {pinMessage && <span className="form-note">{pinMessage}</span>}
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Backups</h2>
          <FileJson size={18} />
        </div>
        <div className="settings-actions">
          <button type="button" onClick={exportBackup}>
            <Download size={17} />
            JSON
          </button>
          <label className="file-button">
            <Upload size={17} />
            Import
            <input type="file" accept="application/json,.json" onChange={handleImport} />
          </label>
          <button type="button" onClick={exportCsv}>
            <Download size={17} />
            CSV
          </button>
          <button className="danger" type="button" onClick={clearData}>
            <Trash2 size={17} />
            Clear
          </button>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <h2>Storage</h2>
          <Database size={18} />
        </div>
        <div className="status-list">
          {statusRows.map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
