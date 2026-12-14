"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, Leaf, LogOut, PlusCircle, ShieldCheck } from "lucide-react";
import type { Profile } from "@/types/domain";

interface NavbarProps {
  initialUser: Profile | null;
}

export function Navbar({ initialUser }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const dashboardHref = initialUser
    ? initialUser.role === "donor"
      ? "/donor"
      : initialUser.role === "ngo"
        ? "/ngo"
        : "/admin"
    : null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  }

  const navLinkClass = (href: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-emerald-100 text-emerald-900"
        : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900/10 bg-[#faf8f3]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-emerald-950"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>FoodBridge</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <Link href="/impact" className={navLinkClass("/impact")}>
            Live Impact
          </Link>
          <Link href="/disclaimer" className={navLinkClass("/disclaimer")}>
            Food Safety
          </Link>
          {dashboardHref && (
            <Link href={dashboardHref} className={navLinkClass(dashboardHref)}>
              {initialUser?.role === "donor"
                ? "Donor Dashboard"
                : initialUser?.role === "ngo"
                  ? "NGO Feed"
                  : "Admin Console"}
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {initialUser ? (
            <>
              {initialUser.role === "donor" && (
                <Link
                  href="/donor/new"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Post Food
                </Link>
              )}
              <div className="flex items-center gap-2 rounded-lg border border-emerald-900/10 bg-white px-3 py-1.5 text-xs">
                <span className="font-semibold text-slate-800 max-w-[160px] truncate">
                  {initialUser.orgName}
                </span>
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium uppercase text-emerald-800">
                  {initialUser.role}
                </span>
                {initialUser.role === "ngo" && initialUser.verified && (
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-700"
                    aria-label="Verified NGO"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-emerald-50 md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-emerald-900/10 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              href="/impact"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass("/impact")}
            >
              Live Impact
            </Link>
            <Link
              href="/disclaimer"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass("/disclaimer")}
            >
              Food Safety & Disclaimer
            </Link>
            {dashboardHref && (
              <Link
                href={dashboardHref}
                onClick={() => setMenuOpen(false)}
                className={navLinkClass(dashboardHref)}
              >
                My Dashboard
              </Link>
            )}
            {initialUser?.role === "donor" && (
              <Link
                href="/donor/new"
                onClick={() => setMenuOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Post Surplus Food
              </Link>
            )}
            {initialUser ? (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="mt-1 flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out ({initialUser.orgName})
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-800"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
