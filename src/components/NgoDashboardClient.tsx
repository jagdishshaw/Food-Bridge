"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import { CollectModal } from "@/components/CollectModal";
import { CountdownTimer } from "@/components/CountdownTimer";
import { ListingsMap } from "@/components/ListingsMap";
import { ReportModal } from "@/components/ReportModal";
import { StatusBadge, VegBadge } from "@/components/StatusBadge";
import { FOOD_TYPE_LABELS, FOOD_TYPES } from "@/lib/validation";
import type { FoodType, ListingWithContext, Profile } from "@/types/domain";

const RADIUS_OPTIONS = [2, 5, 10, 25] as const;

export function NgoDashboardClient({ user }: { user: Profile }) {
  const [activeTab, setActiveTab] = useState<"feed" | "claims">("feed");
  const [feed, setFeed] = useState<ListingWithContext[]>([]);
  const [claims, setClaims] = useState<ListingWithContext[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingClaims, setLoadingClaims] = useState(true);

  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [foodType, setFoodType] = useState<FoodType | "all">("all");
  const [vegOnly, setVegOnly] = useState(false);
  const [minQtyKg, setMinQtyKg] = useState<number>(0);
  const [sort, setSort] = useState<"recommended" | "distance" | "urgency">(
    "recommended"
  );
  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [collectTarget, setCollectTarget] = useState<ListingWithContext | null>(
    null
  );
  const [reportTarget, setReportTarget] = useState<ListingWithContext | null>(
    null
  );

  const loadFeed = useCallback(async () => {
    setLoadingFeed(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        radiusKm: String(radiusKm),
        foodType,
        vegOnly: String(vegOnly),
        minQuantityKg: String(minQtyKg),
        sort,
      });
      const res = await fetch(`/api/listings?${params.toString()}`);
      const data = (await res.json()) as {
        listings?: ListingWithContext[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load nearby listings.");
        return;
      }
      setFeed(data.listings ?? []);
    } catch {
      setError("Network error while fetching nearby surplus listings.");
    } finally {
      setLoadingFeed(false);
    }
  }, [radiusKm, foodType, vegOnly, minQtyKg, sort]);

  const loadClaims = useCallback(async () => {
    setLoadingClaims(true);
    try {
      const res = await fetch("/api/ngo/claims");
      const data = (await res.json()) as {
        claims?: ListingWithContext[];
      };
      if (res.ok) {
        setClaims(data.claims ?? []);
      }
    } finally {
      setLoadingClaims(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  async function handleClaim(listingId: string) {
    setBusyId(listingId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/claim`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        listing?: ListingWithContext;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        setError(data.error ?? "Unable to claim listing.");
        void loadFeed();
        return;
      }
      setNotice(
        `Claimed "${data.listing.title}"! Switched to My Claims so you can coordinate pickup.`
      );
      setActiveTab("claims");
      await Promise.all([loadFeed(), loadClaims()]);
    } catch {
      setError("Network error while claiming listing.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelClaim(listingId: string) {
    setBusyId(listingId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/cancel`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        listing?: ListingWithContext;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not cancel claim.");
        return;
      }
      setNotice("Claim cancelled. The listing is Available again for other NGOs.");
      await Promise.all([loadFeed(), loadClaims()]);
    } finally {
      setBusyId(null);
    }
  }

  const activeClaimCount = claims.filter((c) => c.status === "claimed").length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-emerald-950 sm:text-3xl">
              NGO Pickup Feed
            </h1>
            {user.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified NGO
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Pending Verification
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            Showing surplus donations near {user.orgName} ({user.address}).
          </p>
        </div>

        {/* Main tabs */}
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("feed")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "feed"
                ? "bg-emerald-700 text-white"
                : "text-slate-700 hover:bg-emerald-50"
            }`}
          >
            Nearby Available ({feed.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("claims")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "claims"
                ? "bg-emerald-700 text-white"
                : "text-slate-700 hover:bg-emerald-50"
            }`}
          >
            My Claims ({activeClaimCount} active)
          </button>
        </div>
      </div>

      {!user.verified && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Admin verification required before claiming</p>
            <p className="mt-0.5 text-xs">
              You can browse nearby food listings and view distances now. Once a FoodBridge admin approves{" "}
              <strong>{user.orgName}</strong>, the Claim button will unlock automatically.
            </p>
          </div>
        </div>
      )}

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

      {activeTab === "feed" ? (
        <div className="space-y-5">
          {/* Filters Bar */}
          <div className="grid gap-3 rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label
                htmlFor="radiusFilter"
                className="block text-xs font-semibold text-slate-600"
              >
                Radius
              </label>
              <select
                id="radiusFilter"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                {RADIUS_OPTIONS.map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="foodTypeFilter"
                className="block text-xs font-semibold text-slate-600"
              >
                Food Type
              </label>
              <select
                id="foodTypeFilter"
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as FoodType | "all")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="all">All Categories</option>
                {FOOD_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {FOOD_TYPE_LABELS[ft]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="minQtyFilter"
                className="block text-xs font-semibold text-slate-600"
              >
                Minimum Quantity
              </label>
              <select
                id="minQtyFilter"
                value={minQtyKg}
                onChange={(e) => setMinQtyKg(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value={0}>Any quantity</option>
                <option value={5}>At least 5 kg</option>
                <option value={15}>At least 15 kg</option>
                <option value={30}>At least 30 kg</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sortFilter"
                className="block text-xs font-semibold text-slate-600"
              >
                Sort By
              </label>
              <select
                id="sortFilter"
                value={sort}
                onChange={(e) =>
                  setSort(
                    e.target.value as "recommended" | "distance" | "urgency"
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="recommended">Urgency & Distance</option>
                <option value="distance">Closest First</option>
                <option value="urgency">Expiring Soonest</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={vegOnly}
                  onChange={(e) => setVegOnly(e.target.checked)}
                  className="h-4 w-4 rounded text-emerald-700"
                />
                Veg only
              </label>
            </div>

            <div className="flex items-end">
              <div className="flex w-full rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-xs font-semibold">
                {(["split", "list", "map"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`flex-1 rounded-md py-1.5 capitalize ${
                      viewMode === mode
                        ? "bg-white text-emerald-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadingFeed ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-700" />
              Searching nearby surplus food...
            </div>
          ) : (
            <div
              className={`grid gap-6 ${
                viewMode === "split" ? "lg:grid-cols-12" : "grid-cols-1"
              }`}
            >
              {viewMode !== "map" && (
                <div
                  className={
                    viewMode === "split" ? "space-y-4 lg:col-span-7" : "grid gap-4 md:grid-cols-2"
                  }
                >
                  {feed.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center md:col-span-2">
                      <MapIcon
                        className="mx-auto h-8 w-8 text-slate-400"
                        aria-hidden="true"
                      />
                      <p className="mt-2 text-base font-semibold text-slate-800">
                        No available listings within {radiusKm} km
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try expanding your search radius to 25 km or clearing filters.
                      </p>
                    </div>
                  ) : (
                    feed.map((item) => (
                      <article
                        key={item.id}
                        onMouseEnter={() => setSelectedId(item.id)}
                        className={`rounded-2xl border bg-white p-5 shadow-xs transition-all ${
                          selectedId === item.id
                            ? "border-emerald-600 ring-1 ring-emerald-600"
                            : "border-emerald-900/10"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <VegBadge vegFlag={item.vegFlag} />
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              {FOOD_TYPE_LABELS[item.foodType]}
                            </span>
                            {item.distanceKm !== undefined && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                                <Navigation className="h-3 w-3" aria-hidden="true" />
                                {item.distanceKm} km away
                              </span>
                            )}
                          </div>
                          <CountdownTimer safeUntil={item.safeUntil} compact />
                        </div>

                        <div className="mt-3 flex gap-3">
                          {item.photoUrl && (
                            <img
                              src={item.photoUrl}
                              alt={item.title}
                              className="h-20 w-20 shrink-0 rounded-xl object-cover border border-slate-200"
                            />
                          )}
                          <div className="space-y-1">
                            <h2 className="text-lg font-bold text-slate-900">
                              {item.title}
                            </h2>
                            <p className="text-xs font-semibold text-emerald-900">
                              {item.quantity} {item.unit} (~{item.quantityKg} kg) &bull;{" "}
                              <span className="font-normal text-slate-600">
                                Donor: {item.donorOrgName}
                              </span>
                            </p>
                            <p className="flex items-start gap-1 text-xs text-slate-600">
                              <MapPin
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                              {item.pickupAddress}
                            </p>
                          </div>
                        </div>

                        {item.notes && (
                          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                            {item.notes}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <div className="text-xs text-slate-500">
                            Pickup:{" "}
                            {new Date(item.pickupWindowStart).toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" }
                            )}{" "}
                            –{" "}
                            {new Date(item.pickupWindowEnd).toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" }
                            )}{" "}
                            &bull;{" "}
                            <span className="text-emerald-800 font-medium">
                              Safety checklist verified
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={!user.verified || busyId === item.id}
                            onClick={() => void handleClaim(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                          >
                            {busyId === item.id && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            {user.verified ? "Claim Pickup" : "Verification Pending"}
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}

              {viewMode !== "list" && (
                <div className={viewMode === "split" ? "lg:col-span-5" : ""}>
                  <div className="sticky top-20 space-y-2">
                    <ListingsMap
                      ngoLat={user.lat}
                      ngoLng={user.lng}
                      ngoName={user.orgName}
                      listings={feed}
                      selectedId={selectedId}
                      onSelectListing={setSelectedId}
                    />
                    <p className="text-xs text-slate-500">
                      Blue pin: {user.orgName}. Green/amber/red pins: available food sorted by expiry urgency.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* My Claims Tab */
        <div className="space-y-4">
          {loadingClaims ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-700" />
              Loading your claimed pickups...
            </div>
          ) : claims.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-semibold text-slate-800">
                No claimed pickups yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Browse the Nearby Available tab and claim surplus food to coordinate collection.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {claims.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={item.status} />
                        <VegBadge vegFlag={item.vegFlag} />
                      </div>
                      {item.status === "claimed" && (
                        <CountdownTimer safeUntil={item.safeUntil} compact />
                      )}
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {item.title}
                      </h2>
                      <p className="text-xs font-medium text-slate-600">
                        {item.donorOrgName} &bull; {item.quantity} {item.unit}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {item.pickupAddress}
                      </p>
                      {item.donorPhone && (
                        <p className="flex items-center gap-1.5 font-semibold text-emerald-900">
                          <Phone className="h-3.5 w-3.5 shrink-0" />
                          {item.donorContactName}: {item.donorPhone}
                        </p>
                      )}
                    </div>

                    {item.status === "collected" && (
                      <p className="text-xs font-semibold text-teal-800">
                        Confirmed collected:{" "}
                        {item.actualQuantity ?? item.quantity} {item.unit}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                    {item.status === "claimed" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleCancelClaim(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel Claim
                        </button>
                        <button
                          type="button"
                          onClick={() => setCollectTarget(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Collected
                        </button>
                      </>
                    )}

                    {item.status === "collected" && (
                      <button
                        type="button"
                        onClick={() => setReportTarget(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
        </div>
      )}

      {collectTarget && (
        <CollectModal
          listing={collectTarget}
          onClose={() => setCollectTarget(null)}
          onConfirmed={(updated) => {
            setClaims((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            );
            setCollectTarget(null);
            setNotice(
              `Marked "${updated.title}" collected (${updated.actualQuantity} ${updated.unit}).`
            );
          }}
        />
      )}

      {reportTarget && (
        <ReportModal
          listing={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={() => {
            setReportTarget(null);
            setNotice("Feedback submitted. Thank you!");
          }}
        />
      )}
    </div>
  );
}
