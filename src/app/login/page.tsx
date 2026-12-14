"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2, LogIn, Sparkles } from "lucide-react";
import type { Profile } from "@/types/domain";

const DEMO_ACCOUNTS = [
  {
    label: "Donor (Annapoorna Caterers)",
    email: "donor1@foodbridge.in",
    password: "Password123!",
  },
  {
    label: "Verified NGO (Akshaya Hope)",
    email: "ngo1@foodbridge.in",
    password: "Password123!",
  },
  {
    label: "Pending NGO (Sunrise Outreach)",
    email: "ngo5@foodbridge.in",
    password: "Password123!",
  },
  {
    label: "Admin (Pilot Ops)",
    email: "admin@foodbridge.in",
    password: "Password123!",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = (await res.json()) as { user?: Profile; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Login failed. Please check your credentials.");
        return;
      }

      const defaultDest =
        data.user.role === "donor"
          ? "/donor"
          : data.user.role === "ngo"
            ? "/ngo"
            : "/admin";

      const target =
        nextParam && nextParam.startsWith("/") ? nextParam : defaultDest;
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitLogin(email, password);
  }

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-emerald-950">
            Sign in to FoodBridge
          </h1>
          <p className="text-sm text-slate-600">
            Access your donor, NGO, or admin dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-800"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@organization.org"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-800"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="h-4 w-4" aria-hidden="true" />
            )}
            Sign in
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to FoodBridge?{" "}
          <Link
            href="/signup"
            className="font-semibold text-emerald-700 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      {/* Seeded pilot accounts for quick testing */}
      <div className="rounded-2xl border border-emerald-900/10 bg-emerald-50/70 p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-900">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Demo Accounts (Bengaluru Pilot)
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Click any seeded role below to sign in instantly (password:{" "}
          <code className="rounded bg-white px-1 py-0.5">Password123!</code>):
        </p>
        <div className="mt-3 grid gap-2">
          {DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail(acct.email);
                setPassword(acct.password);
                void submitLogin(acct.email, acct.password);
              }}
              className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-emerald-50 disabled:opacity-60"
            >
              <span>{acct.label}</span>
              <span className="text-slate-500">{acct.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-500">
          Loading sign-in form...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
