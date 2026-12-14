import type { ListingStatus } from "@/types/domain";

const STATUS_STYLES: Record<
  ListingStatus,
  { label: string; classes: string }
> = {
  available: {
    label: "Available",
    classes: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  claimed: {
    label: "Claimed",
    classes: "bg-amber-100 text-amber-900 border-amber-200",
  },
  collected: {
    label: "Collected",
    classes: "bg-teal-100 text-teal-900 border-teal-200",
  },
  expired: {
    label: "Expired",
    classes: "bg-rose-100 text-rose-900 border-rose-200",
  },
  cancelled: {
    label: "Cancelled",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function StatusBadge({ status }: { status: ListingStatus }) {
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

export function VegBadge({ vegFlag }: { vegFlag: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${
        vegFlag
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : "border-rose-300 bg-rose-50 text-rose-900"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-2 w-2 rounded-full ${
          vegFlag ? "bg-emerald-600" : "bg-rose-600"
        }`}
      />
      {vegFlag ? "Veg" : "Non-Veg"}
    </span>
  );
}
