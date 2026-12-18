"use client";

import type { DashboardReport } from "@/lib/report-snapshot";
import { cacheHitShare, committedDiscount, routingShare } from "@/lib/optimizer";
import { ReportActions } from "./report-actions";
import { ReportCta } from "./report-cta";
import { SavingsChart } from "./savings-chart";
import { WorkloadResults } from "./workload-results";
import { money, percentage, pricingDate } from "./format";

export function ResultsDashboard({ report, onEdit }: { report: DashboardReport; onEdit?: () => void }) {
  const budgetChange = Number(report.monthlySavings);
  const assumptions = report.reportAssumptions ?? { routingShare, cacheHitShare, committedDiscount };
  return (
    <div className="results-dashboard grid gap-6">
      <div className="result-summary">
        <p className="result-caption">
          {report.lines.length} {report.lines.length === 1 ? "workload" : "workloads"} · Rates checked{" "}
          <time dateTime={report.pricingCheckedOn}>{pricingDate.format(new Date(report.pricingCheckedOn))}</time>
        </p>
        <dl className="result-summary-grid">
          <div><dt>Current monthly spend</dt><dd>{money(report.monthlyUsd)}</dd></div>
          <div><dt>Optimized monthly spend</dt><dd>{money(report.optimizedUsd)}</dd></div>
          <div className="result-hero-metric"><dt>Monthly savings</dt><dd>{money(report.monthlySavings)}</dd><dd className="result-percent">{percentage(report.savingsPercent)}</dd></div>
          <div><dt>Annual savings</dt><dd>{money(report.annualSavings)}</dd></div>
        </dl>
        {budgetChange === 0 && <p className="result-caption">No monthly savings at these settings. Review the workload details for any unresolved requirements.</p>}
        {budgetChange < 0 && <p className="result-caption">Meeting the selected requirements increases the modeled cost.</p>}
      </div>
      <ReportActions report={report} onEdit={onEdit} />
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SavingsChart savings={report.savings} />
        <div className="grid content-start gap-4">
          <section className="result-card" aria-labelledby="commitment-heading">
            <h3 id="commitment-heading">Meterline committed capacity</h3>
            <p>Scenario with an assumed {assumptions.committedDiscount * 100}% discount on eligible optimized spend.</p>
            <dl className="result-ledger mt-4">
              <div><dt>Extra monthly savings</dt><dd>{money(report.committedSavings)}</dd></div>
              <div><dt>Monthly cost with commitment</dt><dd>{money(report.withCommittedCapacity.optimizedUsd)}</dd></div>
              <div><dt>Total monthly savings with commitment</dt><dd>{money(report.withCommittedCapacity.monthlySavings)}</dd></div>
            </dl>
          </section>
          <ReportCta monthlySavings={report.monthlySavings} reportId={report.reportIdentity?.id} />
        </div>
      </div>
      <WorkloadResults lines={report.lines} />
      <details className="result-card result-method">
        <summary className="cursor-pointer font-semibold">How this estimate works</summary>
        <ul>
          <li>Baseline prices are for uncached standard text tokens. Long-context bands apply where listed. Direct DeepSeek estimates use peak rates and exclude unverified cache hits.</li>
          <li>The engine compares keep, switch, and route plans that meet the requested task tier and token limits. Benchmarks are proxies. Test recommendations on representative requests before migrating.</li>
          <li>Routing assumes up to {assumptions.routingShare * 100}% of traffic can move to another eligible model at the same token averages. Routing infrastructure and migration costs are excluded.</li>
          <li>Cache estimates assume {assumptions.cacheHitShare * 100}% hits on eligible prefixes and the default write rate. Batch savings apply to requests that can wait. Cache and batch combine only where the registry supports both rates.</li>
          <li>Annual figures assume unchanged rates and usage. Estimates exclude taxes, tool charges, and negotiated terms. Report links allow anyone who has the link to see workload metrics.</li>
        </ul>
      </details>
    </div>
  );
}
