"use client";

import { useState } from "react";
import { Loader2, Star, Flag, X } from "lucide-react";
import type { ListingWithContext } from "@/types/domain";

const QUICK_REASONS = [
  "Smooth & hygienic handover",
  "Food temperature or freshness concern",
  "Quantity mismatch",
  "Packaging or container issue",
  "Late pickup / communication delay",
];

interface ReportModalProps {
  listing: ListingWithContext;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReportModal({
  listing,
  onClose,
  onSubmitted,
}: ReportModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [reason, setReason] = useState(QUICK_REASONS[0]!);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/listings/${listing.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, reason, details }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to submit feedback.");
        return;
      }
      onSubmitted();
    } catch {
      setError("Network error while submitting feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="report-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Rate Handover or Report Issue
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
            <span className="block text-sm font-medium text-slate-800">
              Handover Rating
            </span>
            <div className="flex gap-1.5" role="group" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} stars`}
                  className={`rounded-lg border p-2 transition-colors ${
                    rating >= star
                      ? "border-amber-300 bg-amber-50 text-amber-600"
                      : "border-slate-200 text-slate-300"
                  }`}
                >
                  <Star
                    className="h-5 w-5"
                    fill={rating >= star ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reason"
              className="block text-sm font-medium text-slate-800"
            >
              Summary / Issue Category
            </label>
            <select
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {QUICK_REASONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="details"
              className="block text-sm font-medium text-slate-800"
            >
              Details (optional)
            </label>
            <textarea
              id="details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share feedback on packaging, food freshness, or pickup timing..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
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
                <Flag className="h-4 w-4" aria-hidden="true" />
              )}
              Submit Feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
