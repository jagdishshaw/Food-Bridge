"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import type { AdminOverview } from "@/types/domain";

export default function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"users" | "listings" | "reports" | "emails">(
    "users"
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      const json = (await res.json()) as AdminOverview & { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to load admin overview.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function toggleVerify(userId: string, nextVerified: boolean) {
    setBusyId(userId);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verified: nextVerified }),
      });
      if (!res.ok) {
        setError("Could not update verification status.");
        return;
      }
      setNotice(
        nextVerified
          ? "Organization approved and verified."
          : "Organization verification revoked."
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function removeListing(listingId: string) {
    setBusyId(listingId);
    setNotice(null);
    try {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Could not remove listing.");
        return;
      }
      setNotice("Listing cancelled/removed by admin.");
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleReportResolved(reportId: string, resolved: boolean) {
    setBusyId(reportId);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolved }),
      });
      if (!res.ok) {
        setError("Could not update report status.");
        return;
      }
      setNotice(resolved ? "Report marked resolved." : "Report reopened.");
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-700" />
        Loading FoodBridge Admin Console...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error ?? "Unable to load admin data."}
        </div>
      </div>
    );
  }

  const sortedUsers = [...data.users].sort((a, b) => {
    if (a.role === "ngo" && !a.verified && !(b.role === "ngo" && !b.verified)) {
      return -1;
    }
    if (b.role === "ngo" && !b.verified && !(a.role === "ngo" && !a.verified)) {
      return 1;
    }
    return 0;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-extrabold text-emerald-950 sm:text-3xl">
          Admin Operations Console
        </h1>
        <p className="text-sm text-slate-600">
          Verify NGOs and donors, moderate active listings, resolve safety reports, and inspect notifications.
        </p>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-medium text-amber-900">Pending NGOs</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-950 tabular-nums">
            {data.stats.pendingNgos}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Verified NGOs</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800 tabular-nums">
            {data.stats.verifiedNgos}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Donors</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {data.stats.donorsCount}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Available</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {data.stats.availableListings}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Collected</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-800 tabular-nums">
            {data.stats.collectedListings}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-xs font-medium text-rose-900">Open Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-950 tabular-nums">
            {data.stats.unresolvedReports}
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: "users", label: `Organizations (${data.users.length})` },
            { id: "listings", label: `Listings (${data.listings.length})` },
            { id: "reports", label: `Safety Reports (${data.reports.length})` },
            { id: "emails", label: `Email Log (${data.notifications.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              tab === t.id
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-emerald-900/10 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{u.orgName}</p>
                    <p className="text-xs text-slate-500">{u.address}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{u.contactName}</p>
                    <p>{u.email}</p>
                    <p>{u.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    {u.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== "admin" && (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void toggleVerify(u.id, !u.verified)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          u.verified
                            ? "border border-slate-300 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-800"
                            : "bg-emerald-700 text-white hover:bg-emerald-800"
                        }`}
                      >
                        {u.verified ? (
                          <>
                            <XCircle className="h-3.5 w-3.5" />
                            Revoke
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "listings" && (
        <div className="overflow-x-auto rounded-2xl border border-emerald-900/10 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Donor</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.listings.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{l.title}</p>
                    <p className="text-xs text-slate-500">
                      Safe until {new Date(l.safeUntil).toLocaleString()}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {l.donorOrgName}
                    {l.claimedByOrgName && (
                      <p className="text-amber-800">NGO: {l.claimedByOrgName}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">
                    {l.quantity} {l.unit}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status !== "cancelled" && l.status !== "collected" && (
                      <button
                        type="button"
                        disabled={busyId === l.id}
                        onClick={() => void removeListing(l.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {data.reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No post-collection reports submitted yet.
            </div>
          ) : (
            data.reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.resolved
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-rose-100 text-rose-900"
                      }`}
                    >
                      {r.resolved ? "Resolved" : "Open"}
                    </span>
                    {r.rating && (
                      <span className="text-xs font-semibold text-amber-700">
                        Rating: {r.rating}/5
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {r.reason} — {r.listingTitle ?? r.listingId}
                  </p>
                  <p className="text-xs text-slate-600">
                    Reported by {r.reporterOrgName ?? r.reporterId}
                    {r.details ? `: "${r.details}"` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => void toggleReportResolved(r.id, !r.resolved)}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {r.resolved ? "Reopen" : "Mark Resolved"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "emails" && (
        <div className="space-y-2.5">
          {data.notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No email notifications logged yet.
            </div>
          ) : (
            data.notifications.map((n) => (
              <div
                key={n.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {n.subject}
                    </p>
                    <p className="text-xs text-slate-600">
                      To: {n.recipientEmail} &bull; Event: {n.eventType} &bull; Provider:{" "}
                      {n.provider} ({n.status})
                    </p>
                  </div>
                </div>
                <span className="text-xs text-slate-500 shrink-0">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
