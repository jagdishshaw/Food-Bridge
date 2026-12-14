"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { getCountdownInfo } from "@/lib/domain/expiry";

interface CountdownTimerProps {
  safeUntil: string;
  compact?: boolean;
}

export function CountdownTimer({ safeUntil, compact = false }: CountdownTimerProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const info = getCountdownInfo(safeUntil, now);

  const colorClasses =
    info.expired || info.urgency === "critical"
      ? "bg-rose-50 text-rose-800 border-rose-200"
      : info.urgency === "warning"
        ? "bg-amber-50 text-amber-900 border-amber-200"
        : "bg-emerald-50 text-emerald-900 border-emerald-200";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${colorClasses}`}
      title={`Safe to consume until ${new Date(safeUntil).toLocaleString()}`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? info.label : `Safe: ${info.label}`}</span>
    </span>
  );
}
