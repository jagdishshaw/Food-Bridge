"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";
import { APP_CONFIG } from "@/lib/config";
import { FOOD_TYPE_LABELS, FOOD_TYPES } from "@/lib/validation";
import type { FoodType, Profile, QuantityUnit } from "@/types/domain";

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function NewListingPage() {
  const router = useRouter();
  const now = new Date();
  const defaultPrepared = new Date(now.getTime() - 30 * 60_000);
  const defaultSafeUntil = new Date(now.getTime() + 3.5 * 3_600_000);
  const defaultPickupEnd = new Date(now.getTime() + 3 * 3_600_000);

  const [title, setTitle] = useState("");
  const [foodType, setFoodType] = useState<FoodType>("cooked_meals");
  const [vegFlag, setVegFlag] = useState(true);
  const [quantity, setQuantity] = useState("20");
  const [unit, setUnit] = useState<QuantityUnit>("kg");
  const [preparedAt, setPreparedAt] = useState(
    toLocalDateTimeInput(defaultPrepared)
  );
  const [safeUntil, setSafeUntil] = useState(
    toLocalDateTimeInput(defaultSafeUntil)
  );
  const [pickupWindowStart, setPickupWindowStart] = useState(
    toLocalDateTimeInput(now)
  );
  const [pickupWindowEnd, setPickupWindowEnd] = useState(
    toLocalDateTimeInput(defaultPickupEnd)
  );
  const [location, setLocation] = useState<{
    address: string;
    lat: number;
    lng: number;
  }>({
    address: "Koramangala 4th Block, Bengaluru",
    lat: APP_CONFIG.defaultCityCenter.lat,
    lng: APP_CONFIG.defaultCityCenter.lng,
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [notes, setNotes] = useState("");

  // Mandatory 3-point food safety checklist
  const [safetyHygienic, setSafetyHygienic] = useState(false);
  const [safetyCovered, setSafetyCovered] = useState(false);
  const [safetyNotServed, setSafetyNotServed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function prefillProfileAddress() {
      try {
        const res = await fetch("/api/auth/me");
        const data = (await res.json()) as { user?: Profile | null };
        if (data.user) {
          setLocation({
            address: data.user.address,
            lat: data.user.lat,
            lng: data.user.lng,
          });
        }
      } catch {
        // Keep defaults
      }
    }
    void prefillProfileAddress();
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Photo upload failed.");
        return;
      }
      setPhotoUrl(data.url);
    } catch {
      setError("Failed to upload photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!safetyHygienic || !safetyCovered || !safetyNotServed) {
      setError("Please tick all 3 food-safety checklist confirmations before posting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          foodType,
          vegFlag,
          quantity: Number(quantity),
          unit,
          preparedAt: new Date(preparedAt).toISOString(),
          safeUntil: new Date(safeUntil).toISOString(),
          pickupAddress: location.address,
          lat: location.lat,
          lng: location.lng,
          pickupWindowStart: new Date(pickupWindowStart).toISOString(),
          pickupWindowEnd: new Date(pickupWindowEnd).toISOString(),
          photoUrl,
          notes,
          safetyHygienic,
          safetyCovered,
          safetyNotServed,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not publish listing.");
        return;
      }

      router.push("/donor");
      router.refresh();
    } catch {
      setError("Network error while publishing listing.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/donor"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Donor Dashboard
      </Link>

      <div className="mt-4 rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-2xl font-extrabold text-emerald-950">
            Post Surplus Food
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Takes under 60 seconds. Verified NGOs within 25 km are alerted immediately.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          {/* Food details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="title" className="block text-sm font-medium text-slate-800">
                Food Name & Description
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Veg Pulao, Dal Fry & 80 Chapatis"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="foodType" className="block text-sm font-medium text-slate-800">
                Food Category
              </label>
              <select
                id="foodType"
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as FoodType)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              >
                {FOOD_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {FOOD_TYPE_LABELS[ft]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-800">
                Dietary Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVegFlag(true)}
                  aria-pressed={vegFlag}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                    vegFlag
                      ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                      : "border-slate-300 text-slate-600"
                  }`}
                >
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => setVegFlag(false)}
                  aria-pressed={!vegFlag}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                    !vegFlag
                      ? "border-rose-700 bg-rose-50 text-rose-900"
                      : "border-slate-300 text-slate-600"
                  }`}
                >
                  Non-Veg
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quantity" className="block text-sm font-medium text-slate-800">
                Estimated Quantity
              </label>
              <input
                id="quantity"
                type="number"
                step="0.5"
                min="0.5"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="unit" className="block text-sm font-medium text-slate-800">
                Unit
              </label>
              <select
                id="unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as QuantityUnit)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="servings">Servings / Meal Boxes</option>
              </select>
            </div>
          </div>

          {/* Timing & 6h safety */}
          <div className="grid gap-4 rounded-xl border border-emerald-900/10 bg-emerald-50/40 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="preparedAt" className="block text-sm font-medium text-slate-800">
                Prepared At
              </label>
              <input
                id="preparedAt"
                type="datetime-local"
                required
                value={preparedAt}
                onChange={(e) => setPreparedAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="safeUntil" className="block text-sm font-medium text-slate-800">
                Safe to Consume Until (max {APP_CONFIG.maxSafeHours}h from prepared)
              </label>
              <input
                id="safeUntil"
                type="datetime-local"
                required
                value={safeUntil}
                onChange={(e) => setSafeUntil(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pickupWindowStart"
                className="block text-sm font-medium text-slate-800"
              >
                Pickup Window Opens
              </label>
              <input
                id="pickupWindowStart"
                type="datetime-local"
                required
                value={pickupWindowStart}
                onChange={(e) => setPickupWindowStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pickupWindowEnd"
                className="block text-sm font-medium text-slate-800"
              >
                Pickup Window Closes
              </label>
              <input
                id="pickupWindowEnd"
                type="datetime-local"
                required
                value={pickupWindowEnd}
                onChange={(e) => setPickupWindowEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Location */}
          <LocationPicker
            label="Pickup Address & Pin"
            address={location.address}
            lat={location.lat}
            lng={location.lng}
            onChange={setLocation}
          />

          {/* Photo & Notes */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="photoInput"
                className="block text-sm font-medium text-slate-800"
              >
                Optional Food Photo
              </label>
              <label
                htmlFor="photoInput"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
              >
                {uploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
                {photoUrl ? "Change Photo" : "Upload JPG / PNG / WebP"}
              </label>
              <input
                id="photoInput"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt="Uploaded surplus food preview"
                  className="mt-2 h-24 w-full rounded-xl object-cover border border-slate-200"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="notes" className="block text-sm font-medium text-slate-800">
                Pickup Notes (optional)
              </label>
              <textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Back service gate, ask for kitchen supervisor; bring vessels."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Mandatory Food Safety Checklist */}
          <fieldset className="space-y-3 rounded-2xl border border-emerald-700/25 bg-emerald-50/70 p-4">
            <legend className="flex items-center gap-1.5 px-1 text-sm font-bold text-emerald-950">
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Mandatory Food Safety Checklist
            </legend>

            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={safetyHygienic}
                onChange={(e) => setSafetyHygienic(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
              />
              <span>
                Food was prepared and stored hygienically at safe holding temperatures.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={safetyCovered}
                onChange={(e) => setSafetyCovered(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
              />
              <span>
                Containers are clean, covered, and sealed to prevent contamination.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={safetyNotServed}
                onChange={(e) => setSafetyNotServed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
              />
              <span>
                This surplus food has <strong>not</strong> been previously served on individual plates.
              </span>
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            Publish Surplus Listing
          </button>
        </form>
      </div>
    </div>
  );
}
