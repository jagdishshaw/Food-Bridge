"use client";

import { useState } from "react";
import { Loader2, CheckCircle2, X } from "lucide-react";
import type { ListingWithContext } from "@/types/domain";

interface CollectModalProps {
  listing: ListingWithContext;
  onClose: () => void;
  onConfirmed: (updated: ListingWithContext) => void;
}

export function CollectModal({
  listing,
  onClose,
  onConfirmed,
}: CollectModalProps) {
  const [actualQuantity, setActualQuantity] = useState(
    String(listing.quantity)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/listings/${listing.id}/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualQuantity: Number(actualQuantity) }),
      });
      const data = (await res.json()) as {
        listing?: ListingWithContext;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        setError(data.error ?? "Failed to confirm collection.");
        return;
      }
      onConfirmed(data.listing);
    } catch {
      setError("Network error while confirming collection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="collect-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="collect-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Confirm Food Collection
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{listing.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="actualQuantity"
              className="block text-sm font-medium text-slate-800"
            >
              Actual Quantity Collected ({listing.unit})
            </label>
            <input
              id="actualQuantity"
              type="number"
              step="0.1"
              min="0.1"
              required
              value={actualQuantity}
              onChange={(e) => setActualQuantity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <p className="text-xs text-slate-500">
              Originally listed: {listing.quantity} {listing.unit}. This value feeds the public impact counter.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              Mark Collected
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
