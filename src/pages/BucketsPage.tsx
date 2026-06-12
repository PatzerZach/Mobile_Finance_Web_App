import { ArrowDownToLine, ArrowRightLeft, ArrowUpFromLine, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { formatCurrency } from "../lib/money";
import { useFinance } from "../store/FinanceProvider";
import type { Bucket, DerivedBucket } from "../types";
import { BucketModal } from "../components/BucketModal";
import { BucketMoveModal } from "../components/BucketMoveModal";
import { EmptyState, ProgressBar } from "../components/ui";

export function BucketsPage() {
  const { data, derived, deleteBucket } = useFinance();
  const [bucketModalOpen, setBucketModalOpen] = useState(false);
  const [editingBucket, setEditingBucket] = useState<Bucket | undefined>();
  const [moveMode, setMoveMode] = useState<"deposit" | "withdraw" | "transfer" | undefined>();
  const [movingBucket, setMovingBucket] = useState<DerivedBucket | undefined>();
  const activeBuckets = useMemo(() => derived.buckets.filter((bucket) => !bucket.archived), [derived.buckets]);

  function openBucket(bucket?: Bucket) {
    setEditingBucket(bucket);
    setBucketModalOpen(true);
  }

  function openMove(bucket: DerivedBucket, mode: "deposit" | "withdraw" | "transfer") {
    setMovingBucket(bucket);
    setMoveMode(mode);
  }

  async function removeBucket(bucket: DerivedBucket) {
    if (bucket.currentCents !== 0) {
      window.alert("Move the current amount out before deleting this bucket.");
      return;
    }

    const hasHistory = data.transactions.some((transaction) => transaction.bucketId === bucket.id || transaction.toBucketId === bucket.id);
    if (!window.confirm(hasHistory ? "Archive this bucket and keep its transaction history?" : "Delete this bucket?")) {
      return;
    }

    await deleteBucket(bucket.id, hasHistory);
  }

  return (
    <div className="page-stack">
      <section className="section-block">
        <div className="section-heading">
          <h2>Buckets</h2>
          <button className="text-button" type="button" onClick={() => openBucket()}>
            <Plus size={16} />
            Bucket
          </button>
        </div>

        {activeBuckets.length ? (
          <div className="bucket-list">
            {activeBuckets.map((bucket) => (
              <article className="bucket-card" key={bucket.id}>
                <div className="bucket-card-top">
                  <div>
                    <span className="bucket-marker" style={{ background: bucket.color }} />
                    <strong>{bucket.name}</strong>
                  </div>
                  <span>{bucket.progress}%</span>
                </div>
                <div className="bucket-amounts">
                  <strong>{formatCurrency(bucket.currentCents)}</strong>
                  <span>Goal {formatCurrency(bucket.goalCents)}</span>
                </div>
                <ProgressBar value={bucket.progress} tone="indigo" />
                <div className="button-grid">
                  <button type="button" onClick={() => openMove(bucket, "deposit")} aria-label="Move money in">
                    <ArrowDownToLine size={17} />
                    In
                  </button>
                  <button type="button" onClick={() => openMove(bucket, "withdraw")} aria-label="Move money out">
                    <ArrowUpFromLine size={17} />
                    Out
                  </button>
                  <button type="button" onClick={() => openMove(bucket, "transfer")} aria-label="Transfer money">
                    <ArrowRightLeft size={17} />
                    Move
                  </button>
                  <button type="button" onClick={() => openBucket(bucket)} aria-label="Edit bucket">
                    <Pencil size={17} />
                    Edit
                  </button>
                  <button type="button" className="danger" onClick={() => removeBucket(bucket)} aria-label="Delete bucket">
                    <Trash2 size={17} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No buckets yet" detail="Create goals for trips, savings, investments, or custom funds." />
        )}
      </section>

      <BucketModal
        open={bucketModalOpen}
        bucket={editingBucket}
        onClose={() => {
          setBucketModalOpen(false);
          setEditingBucket(undefined);
        }}
      />
      <BucketMoveModal
        open={Boolean(moveMode)}
        mode={moveMode || "deposit"}
        bucket={movingBucket}
        onClose={() => {
          setMoveMode(undefined);
          setMovingBucket(undefined);
        }}
      />
    </div>
  );
}
