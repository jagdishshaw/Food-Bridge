"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Building2, HeartHandshake, Loader2, ShieldAlert } from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";
import { APP_CONFIG } from "@/lib/config";
import type { Profile } from "@/types/domain";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "ngo" ? "ngo" : "donor";

  const [role, setRole] = useState<"donor" | "ngo">(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState<{
    address: string;
    lat: number;
    lng: number;
  }>({
    address: "Koramangala 4th Block, Bengaluru",
    lat: APP_CONFIG.defaultCityCenter.lat,
    lng: APP_CONFIG.defaultCityCenter.lng,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          role,
          orgName,
          contactName,
          phone,
          address: location.address,
          lat: location.lat,
          lng: location.lng,
        }),
      });

      const data = (await res.json()) as { user?: Profile; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Could not create account.");
        return;
      }

      router.push(data.user.role === "donor" ? "/donor" : "/ngo");
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-emerald-950">
            Create a FoodBridge Account
          </h1>
          <p className="text-sm text-slate-600">
            Join as a food donor or an NGO / shelter collecting surplus meals.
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

          {/* Role Picker */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-800">
              I am registering as
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole("donor")}
                aria-pressed={role === "donor"}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  role === "donor"
                    ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Food Donor</p>
                  <p className="text-xs text-slate-600">
                    Hostel, wedding hall, restaurant, or caterer
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("ngo")}
                aria-pressed={role === "ngo"}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  role === "ngo"
                    ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-slate-900">NGO / Shelter</p>
                  <p className="text-xs text-slate-600">
                    Collects & distributes food (admin verified)
                  </p>
                </div>
              </button>
            </div>
          </fieldset>

          {role === "ngo" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p>
                NGO accounts start in <strong>Pending Verification</strong> state. You can browse nearby listings right away, and an Admin will verify your organization before you can claim pickups.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="orgName" className="block text-sm font-medium text-slate-800">
                {role === "donor" ? "Kitchen / Venue Name" : "NGO / Shelter Name"}
              </label>
              <input
                id="orgName"
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder={role === "donor" ? "e.g. Royal Orchid Hall" : "e.g. Hope Shelter Trust"}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contactName" className="block text-sm font-medium text-slate-800">
                Contact Person Name
              </label>
              <input
                id="contactName"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-slate-800">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.org"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="phone" className="block text-sm font-medium text-slate-800">
                Phone Number (for pickup coordination)
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 12345"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-slate-800">
              Password (minimum 6 characters)
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <LocationPicker
            label={
              role === "donor"
                ? "Default Kitchen / Pickup Address & Pin"
                : "NGO Base Address & Pin (used for radius distance)"
            }
            address={location.address}
            lat={location.lat}
            lng={location.lng}
            onChange={setLocation}
          />

          <p className="text-xs text-slate-600">
            By registering, you acknowledge the{" "}
            <Link href="/disclaimer" className="font-semibold text-emerald-700 underline">
              Food Safety Guidelines & Platform Disclaimer
            </Link>
            .
          </p>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Create {role === "donor" ? "Donor" : "NGO"} Account
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-500">
          Loading registration form...
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
