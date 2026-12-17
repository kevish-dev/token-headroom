"use client";

import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { DashboardReport } from "@/lib/report-snapshot";
import { money } from "./format";

const labels = { downgrade: "Model switch", routing: "Routing", batch: "Batch processing", cache: "Prompt caching" } as const;

export function SavingsChart({ savings }: { savings: DashboardReport["savings"] }) {
  const data = Object.entries(labels).map(([key, label]) => ({
    label, value: Number(savings[key as keyof typeof labels]),
  }));
  return (
    <figure className="result-card">
      <figcaption><h3>Where savings come from</h3><p>Monthly contribution by strategy, in USD.</p></figcaption>
      {data.some(({ value }) => value !== 0) ? (
        <div className="mt-4 h-48 min-w-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 192 }}>
            <BarChart layout="vertical" data={data} margin={{ left: 0, right: 10, top: 4, bottom: 0 }} accessibilityLayer={false}>
              <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(value: number) => money(value)} tickCount={4} />
              <YAxis type="category" dataKey="label" width={102} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <ReferenceLine x={0} stroke="var(--control-border)" />
              <Bar dataKey="value" barSize={12} isAnimationActive={false}>
                {data.map(({ label, value }) => <Cell key={label} fill={value < 0 ? "var(--error)" : "var(--green)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <p className="my-5">No operational savings were identified at these settings.</p>}
      <dl className="result-ledger">
        {data.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
      </dl>
    </figure>
  );
}
