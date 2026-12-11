"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function DashboardTrends({
  days,
  height = 216,
}: {
  days: { label: string; count: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={days} margin={{ top: 8, right: 6, left: -28, bottom: 0 }}>
          <defs>
            <linearGradient id="formboxTrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "var(--faint)" }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            dy={6}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, (max: number) => Math.max(1, max)]}
            tick={{ fontSize: 10, fill: "var(--faint)" }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "var(--line-strong)", strokeDasharray: "3 3" }}
            contentStyle={{
              borderRadius: 10,
              border: "1px solid var(--line)",
              background: "var(--elevated)",
              boxShadow: "var(--shadow-md)",
              fontSize: 11,
              color: "var(--ink)",
            }}
            labelStyle={{ color: "var(--muted)", fontSize: 10, marginBottom: 2 }}
            itemStyle={{ color: "var(--ink)", fontSize: 11 }}
          />
          <Area
            dataKey="count"
            name="Responses"
            type="monotone"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#formboxTrend)"
            activeDot={{ r: 3.5, strokeWidth: 2, stroke: "var(--surface)" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
