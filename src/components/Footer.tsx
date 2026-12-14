import Link from "next/link";
import { Leaf } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-emerald-900/10 bg-[#f3efe5] text-slate-700">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-emerald-950">FoodBridge</p>
            <p className="text-xs text-slate-600">
              Connecting surplus food donors with verified local NGOs before good food goes to waste.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link href="/impact" className="hover:text-emerald-800 hover:underline">
            Impact Dashboard
          </Link>
          <Link href="/disclaimer" className="hover:text-emerald-800 hover:underline">
            Food Safety & Disclaimer
          </Link>
          <Link href="/signup?role=donor" className="hover:text-emerald-800 hover:underline">
            Donate Surplus
          </Link>
          <Link href="/signup?role=ngo" className="hover:text-emerald-800 hover:underline">
            Register NGO
          </Link>
        </div>
      </div>
    </footer>
  );
}
