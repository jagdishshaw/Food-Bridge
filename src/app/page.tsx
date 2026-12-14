import Link from "next/link";
import {
  ArrowRight,
  Clock,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Utensils,
} from "lucide-react";
import { getBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const backend = getBackend();
  const impact = await backend.getImpactStats();

  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="border-b border-emerald-900/10 bg-gradient-to-b from-[#f0f7f2] to-[#faf8f3]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-900 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Post surplus food in under 60 seconds &bull; Free pilot platform
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl lg:leading-[1.12]">
              Surplus food deserves a plate, not a bin.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
              FoodBridge connects hostels, wedding halls, restaurants, and caterers with{" "}
              <strong className="font-semibold text-emerald-950">admin-verified NGOs nearby</strong>{" "}
              before freshly prepared surplus food expires.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup?role=donor"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors"
              >
                Donate Surplus Food
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/signup?role=ngo"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-800/25 bg-white px-6 py-3.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 transition-colors"
              >
                Register Your NGO
                <HeartHandshake className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl px-4 py-3.5 text-sm font-semibold text-emerald-900 hover:underline"
              >
                Sign in &rarr;
              </Link>
            </div>

            <p className="text-xs text-slate-600">
              Built with strict food-safety time limits (max 6h window), verified NGO pickups, and real-time impact tracking.
            </p>
          </div>

          {/* Live Impact Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                    Live Pilot Impact
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">
                    Redirected Before Waste
                  </h2>
                </div>
                <Link
                  href="/impact"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Full dashboard &rarr;
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-emerald-50/80 p-4">
                  <p className="text-xs font-medium text-emerald-900">Food Redirected</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-950 tabular-nums">
                    {impact.totalKgRedirected.toLocaleString()} kg
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/90 p-4">
                  <p className="text-xs font-medium text-amber-900">Estimated Meals</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-950 tabular-nums">
                    {impact.estimatedMeals.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-600">Active Listings Now</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                    {impact.activeListingsCount}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-600">Verified NGOs</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                    {impact.verifiedNgosCount}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                1 meal estimated at {impact.mealWeightKg} kg &bull; ~
                {impact.co2AvoidedKg.toLocaleString()} kg CO2e avoided.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works in 3 Steps */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            How FoodBridge Works
          </p>
          <h2 className="mt-1 text-2xl font-bold text-emerald-950 sm:text-3xl">
            From kitchen surplus to community table in 3 simple steps
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              1. Post in under 60 seconds
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Donors enter food type, quantity, pickup window, and confirm a 3-point hygiene checklist. Listings auto-expire once the safe-until deadline passes.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              2. Verified NGOs claim nearby
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Admin-verified NGOs within 2–25 km get notified and see live listings on a distance-sorted feed and OpenStreetMap view. Atomic locking prevents double claims.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
              <Utensils className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              3. Collect & track impact
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Donor or NGO confirms handover and records the actual weight collected. Public impact metrics and weekly rescue trends update automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Trust & Safety Callout */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-emerald-900/15 bg-emerald-900 px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10">
          <div className="flex items-start gap-4">
            <ShieldCheck className="mt-0.5 h-8 w-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold">Safety-first surplus coordination</h2>
              <p className="mt-1 max-w-2xl text-sm text-emerald-100">
                Mandatory 6-hour max consumption windows, hygienic storage confirmation, admin-vetted NGOs, and post-collection issue reporting.
              </p>
            </div>
          </div>
          <Link
            href="/disclaimer"
            className="shrink-0 rounded-xl bg-white px-5 py-3 text-center text-sm font-semibold text-emerald-950 hover:bg-emerald-50"
          >
            Read Safety Policy
          </Link>
        </div>
      </section>
    </div>
  );
}
