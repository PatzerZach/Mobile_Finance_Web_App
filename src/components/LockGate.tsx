import { FormEvent, useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { verifyPasscode } from "../lib/passcode";
import { useFinance } from "../store/FinanceProvider";

export function LockGate({ children }: { children: React.ReactNode }) {
  const { data, loading } = useFinance();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const settings = data.settings;
  const locked = settings.appLockEnabled && settings.passcodeHash && settings.passcodeSalt && !unlocked;

  useEffect(() => {
    if (!settings.appLockEnabled) {
      setUnlocked(true);
    }
    if (settings.appLockEnabled) {
      setUnlocked(false);
    }
  }, [settings.appLockEnabled, settings.passcodeHash]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "hidden" && settings.appLockEnabled) {
        setUnlocked(false);
        setPin("");
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [settings.appLockEnabled]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!settings.passcodeHash || !settings.passcodeSalt) {
      return;
    }

    const valid = await verifyPasscode(pin, settings.passcodeHash, settings.passcodeSalt);
    if (valid) {
      setUnlocked(true);
      setPin("");
      setError("");
    } else {
      setError("Try again");
      setPin("");
    }
  }

  if (loading || !locked) {
    return <>{children}</>;
  }

  return (
    <main className="lock-screen">
      <div className="lock-card">
        <div className="lock-icon">
          <LockKeyhole size={30} />
        </div>
        <h1>Pocket Ledger</h1>
        <form onSubmit={handleSubmit}>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={12}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
            aria-label="PIN"
            placeholder="PIN"
          />
          <button className="primary-button" type="submit">
            Unlock
          </button>
        </form>
        {error && <span className="form-error">{error}</span>}
      </div>
    </main>
  );
}
