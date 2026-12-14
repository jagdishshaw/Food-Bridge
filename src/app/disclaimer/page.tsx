import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2 border-b border-emerald-900/10 pb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
          Trust, Hygiene & Liability
        </p>
        <h1 className="text-3xl font-extrabold text-emerald-950">
          Food Safety Guidelines & Platform Disclaimer
        </h1>
        <p className="text-sm text-slate-600">
          Please read how FoodBridge operates before donating or collecting surplus food.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" aria-hidden="true" />
          <div className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">Platform Connector Disclaimer</h2>
            <p>
              <strong>FoodBridge is a coordination connector, not a food safety guarantor, caterer, or regulatory inspector.</strong>{" "}
              We provide digital tools to match food donors with verified NGOs quickly, but we do not physically inspect, test, store, or transport food.
            </p>
            <p>
              Donors remain solely responsible for ensuring donated food is fresh, uncontaminated, hygienically stored, and accurately described. Collecting NGOs remain responsible for inspecting food at handover, maintaining safe transport temperatures, and deciding whether to distribute it.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-emerald-900/10 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Donor Safety Rules</h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              <strong>Maximum 6-hour window:</strong> FoodBridge rejects listings whose{" "}
              <em>safe-to-consume-until</em> time exceeds 6 hours from preparation time.
            </li>
            <li>
              <strong>Mandatory 3-point checklist:</strong> Every listing requires confirmation that food was stored hygienically, kept covered/sealed, and has never been previously served to guests.
            </li>
            <li>
              <strong>Clear labelling:</strong> Accurately mark Vegetarian / Non-Vegetarian status and include allergen or storage notes.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-emerald-900/10 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">NGO Verification & Pickup</h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              <strong>Admin verification required:</strong> Newly registered NGOs cannot claim food until an administrator verifies their organization details.
            </li>
            <li>
              <strong>Inspect on arrival:</strong> Check aroma, temperature, and container seals at pickup. If unsafe, do not accept the batch and submit an issue report immediately.
            </li>
            <li>
              <strong>Cancel early if delayed:</strong> If your vehicle cannot arrive within the pickup window, cancel the claim so nearby NGOs can step in before food expires.
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-700">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Reporting Issues & Moderation</h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-700">
          After every completed collection, both donors and NGOs can rate the handover and flag any hygiene, packaging, or timing issues. Platform admins review flagged listings and can revoke verification or remove listings at any time.
        </p>
        <div className="pt-2">
          <Link
            href="/signup"
            className="inline-flex items-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Back to Registration
          </Link>
        </div>
      </section>
    </div>
  );
}
