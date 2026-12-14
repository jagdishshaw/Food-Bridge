import Link from "next/link";
import { Leaf, Scale, Users, Building2, UtensilsCrossed, CloudSun } from "lucide-react";
import { getBackend } from "@/lib/backend";
import { ImpactCharts } from "@/components/ImpactCharts";

export const dynamic = "force-dynamic";

export default async function ImpactPage() {
  const backend = getBackend();
  const stats = await backend.getImpactStats();

  const cards = [
    {
      label: "Total Food Redirected",
      value: `${stats.totalKgRedirected.toLocaleString()} kg`,
      sub: `${stats.totalDonationsCollected} completed pickups`,
      icon: Scale,
      bg: "bg-emerald-50 text-emerald-900",
    },
    {
      label: "Estimated Meals Served",
      value: stats.estimatedMeals.toLocaleString(),
      sub: `Calculated at ${stats.mealWeightKg} kg / meal`,
      icon: UtensilsCrossed,
      bg: "bg-amber-50 text-amber-900",
    },
    {
      label: "Estimated CO2 Avoided",
      value: `${stats.co2AvoidedKg.toLocaleString()} kg`,
      sub: "Approx. 2.5 kg CO2e per kg rescued",
      icon: CloudSun,
      bg: "bg-teal-50 text-teal-900",
    },
    {
      label: "Active Donors",
      value: stats.donorsCount.toLocaleString(),
      sub: "Hostels, restaurants, caterers & halls",
      icon: Building2,
      bg: "bg-slate-100 text-slate-900",
    },
    {
      label: "Verified NGOs",
      value: stats.verifiedNgosCount.toLocaleString(),
      sub: "Admin-approved collection partners",
      icon: Users,
      bg: "bg-emerald-50 text-emerald-900",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-emerald-900/10 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            Public Transparency Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-emerald-950">
            FoodBridge Community Impact
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time measurement of verified food pickups redirected from landfills to shelters and community kitchens.
          </p>
        </div>

        <Link
          href="/signup"
          className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Join the Pilot
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-xs"
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.bg}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-medium text-slate-600">{card.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Weekly Chart + Breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Weekly Surplus Redirected (kg)
              </h2>
              <p className="text-xs text-slate-500">
                Aggregated from actual quantities confirmed at handover
              </p>
            </div>
          </div>
          <ImpactCharts data={stats.weeklySeries} />
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Weekly Summary</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {stats.weeklySeries.map((pt) => (
              <li key={pt.week} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-slate-800">Week of {pt.week}</p>
                  <p className="text-xs text-slate-500">
                    {pt.donationsCount} pickups &bull; ~{pt.mealsEstimated} meals
                  </p>
                </div>
                <span className="font-bold text-emerald-800 tabular-nums">
                  {pt.kgRedirected} kg
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-emerald-50 p-4 text-xs text-emerald-950">
            <strong>Methodology:</strong> Only listings with status{" "}
            <code className="rounded bg-white px-1 py-0.5">collected</code> count toward
            redirected weight, using the confirmed actual quantity recorded at pickup.
          </div>
        </div>
      </div>
    </div>
  );
}
