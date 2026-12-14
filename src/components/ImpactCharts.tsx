"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeeklyImpactPoint } from "@/types/domain";

export function ImpactCharts({ data }: { data: WeeklyImpactPoint[] }) {
  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500">
        No weekly collection data yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="week"
            tick={{ fontSize: 12, fill: "#334155" }}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#334155" }}
            axisLine={{ stroke: "#cbd5e1" }}
            unit=" kg"
          />
          <Tooltip
            contentStyle={{
              borderRadius: "10px",
              borderColor: "#d1fae5",
              fontSize: "13px",
            }}
            formatter={(value: number, name: string) => {
              if (name === "kgRedirected") return [`${value} kg`, "Food Redirected"];
              if (name === "donationsCount") return [value, "Donations"];
              return [value, name];
            }}
          />
          <Bar
            dataKey="kgRedirected"
            name="kgRedirected"
            fill="#15803d"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
