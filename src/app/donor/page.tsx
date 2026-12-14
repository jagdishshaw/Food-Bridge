"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  PlusCircle,
  Star,
  Trash2,
} from "lucide-react";
import { CollectModal } from "@/components/CollectModal";
import { CountdownTimer } from "@/components/CountdownTimer";
import { ReportModal } from "@/components/ReportModal";
import { StatusBadge, VegBadge } from "@/components/StatusBadge";
import { FOOD_TYPE_LABELS } from "@/lib/validation";
import type { ListingStatus, ListingWithContext } from "@/types/domain";

const STATUS_TABS: Array<{ id: "all" | ListingStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "available", label: "Available" },
  { id: "claimed", label: "Claimed" },
  { id: "collected", label: "Collected" },
  { id: "expired", label: "Expired" },
];

export default function DonorDashboardPage() {
  const [listings, setListings] = useState<ListingWithContext[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | ListingStatus>("all");
  const [collectTarget, setCollectTarget] = useState<ListingWithContext | null>(
    null
  );
  const [reportTarget, setReportTarget] = useState<ListingWithContext | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/listings?scope=mine");
      const data = (await res.json()) as {
        listings?: ListingWithContext[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load your listings.");
        return;
      }
      setListings(data.listings ?? []);
    } catch {
      setError("Network error while loading your donations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  async function handleCancelListing(id: string) {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
      const data = (await res.json()) as {
        listing?: ListingWithContext;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        setError(data.error ?? "Could not cancel listing.");
        return;
      }
      setListings((prev) =>
        prev.map((item) => (item.id === id ? data.listing! : item))
      );
      setNotice("Listing cancelled.");
    } finally {
      setBusyId(null);
    }
  }

  const filtered =
    tab === "all" ? listings : listings.filter((l) => l.status === tab);

  const totalCollectedKg = listings
    .filter((l) => l.status === "collected")
    .reduce((sum, l) => sum + (l.actualQuantity ?? l.quantityKg), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-emerald-950 sm:text-3xl">
            Donor Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Post surplus food in under 60 seconds and track verified NGO pickups.
          </p>
        </div>

        <Link
          href="/donor/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Post Surplus Food
        </Link>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Available Now</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800 tabular-nums">
            {listings.filter((l) => l.status === "available").length}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Awaiting Pickup</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-700 tabular-nums">
            {listings.filter((l) => l.status === "claimed").length}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Collected</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-800 tabular-nums">
            {listings.filter((l) => l.status === "collected").length}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Kg Redirected</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {Math.round(totalCollectedKg * 10) / 10} kg
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-emerald-700 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-700" />
          Loading your surplus donations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">
            No donations in this view yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Have surplus meals from an event, hostel mess, or kitchen? Post them in under 60 seconds.
          </p>
          <Link
            href="/donor/new"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Create Listing
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    <VegBadge vegFlag={item.vegFlag} />
                  </div>
                  {(item.status === "available" || item.status === "claimed") && (
                    <CountdownTimer safeUntil={item.safeUntil} compact />
                  )}
                </div>

                <div className="flex gap-3">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.title}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover border border-slate-200"
                    />
                  )}
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="text-xs font-medium text-slate-600">
                      {FOOD_TYPE_LABELS[item.foodType]} &bull;{" "}
                      <span className="font-bold text-emerald-900">
                        {item.quantity} {item.unit}
                      </span>{" "}
                      (~{item.quantityKg} kg)
                    </p>
                  </div>
                </div>

                <p className="flex items-start gap-1.5 text-xs text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{item.pickupAddress}</span>
                </p>

                <p className="text-xs text-slate-500">
                  Pickup window:{" "}
                  {new Date(item.pickupWindowStart).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  –{" "}
                  {new Date(item.pickupWindowEnd).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>

                {item.status === "claimed" && item.claimedByOrgName && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    <p className="font-semibold">
                      Claimed by: {item.claimedByOrgName}
                    </p>
                    {item.claimedByPhone && (
                      <p className="mt-0.5 flex items-center gap-1">
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        {item.claimedByPhone}
                      </p>
                    )}
                  </div>
                )}

                {item.status === "collected" && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-950">
                    <p className="font-semibold">
                      Collected{item.claimedByOrgName ? ` by ${item.claimedByOrgName}` : ""}
                    </p>
                    <p className="mt-0.5">
                      Confirmed quantity:{" "}
                      <strong>
                        {item.actualQuantity ?? item.quantity} {item.unit}
                      </strong>
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                {item.status === "available" && (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void handleCancelListing(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel Listing
                  </button>
                )}

                {item.status === "claimed" && (
                  <button
                    type="button"
                    onClick={() => setCollectTarget(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirm Collection
                  </button>
                )}

                {item.status === "collected" && (
                  <button
                    type="button"
                    onClick={() => setReportTarget(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    Rate / Report Issue
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {collectTarget && (
        <CollectModal
          listing={collectTarget}
          onClose={() => setCollectTarget(null)}
          onConfirmed={(updated) => {
            setListings((prev) =>
              prev.map((l) => (l.id === updated.id ? updated : l))
            );
            setCollectTarget(null);
            setNotice(`Collection confirmed for "${updated.title}".`);
          }}
        />
      )}

      {reportTarget && (
        <ReportModal
          listing={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={() => {
            setReportTarget(null);
            setNotice("Thank you! Your handover feedback has been recorded.");
            void loadListings();
          }}
        />
      )}
    </div>
  );
}
