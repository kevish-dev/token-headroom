import { pricingCheckedOn } from "@/lib/catalog";
import { tierNames } from "@/lib/model-tiers";
import { cacheHitShare, committedDiscount, leverNames, routingShare, type optimizeWorkloads } from "@/lib/optimizer";
import { tasks } from "@/lib/workloads";
import type Decimal from "decimal.js";
import { Table, TableCell, TableHead } from "./comparison-table";

type Report = ReturnType<typeof optimizeWorkloads>;

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const pricingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function money(amount: Decimal) {
  if (!amount.isZero() && amount.abs().lt(0.01)) return amount.isNegative() ? "−<$0.01" : "<$0.01";
  return dollars.format(amount.toNumber());
}

const routingPercent = routingShare * 100;

function recommendation(line: Report["lines"][number]) {
  if (line.chosen.kind === "unresolved") return "No available plan meets this workload’s requirements. The estimate retains its current cost.";
  if (line.chosen.kind === "route") {
    return `Keep ${line.model.name} for harder requests and evaluate ${line.chosen.model.name} on up to ${routingPercent}% of traffic.`;
  }
  if (line.chosen.kind === "switch") {
    return `Switch to ${line.chosen.model.name} after a workload evaluation. It meets the selected tier at the lowest modeled cost.`;
  }
  if (line.savings.batch.gt(0) || line.savings.cache.gt(0)) {
    return `Keep ${line.model.name} and apply the priced batch or cache changes below.`;
  }
  return `Keep ${line.model.name}. No cheaper change meets the selected requirements under these assumptions.`;
}

function tradeOff(line: Report["lines"][number], tier: number) {
  if (tier < line.currentTier) return "Lower tier. Compare on real requests.";
  if (tier > line.currentTier) return "Higher estimated task fit. Verify migration effort.";
  return "Same tier. Check prompt and tool compatibility.";
}

export function CostReport({ result }: { result: Report | null }) {
  if (!result) return (
    <div className="report-empty">
      <p>Add a workload and calculate spend to compare your current bill with optimized costs.</p>
      <dl className="cost-totals">
        <div><dt>Current</dt><dd aria-label="Pending">—</dd></div>
        <div><dt>Optimized monthly spend</dt><dd aria-label="Pending">—</dd></div>
        <div><dt>Estimated annual savings</dt><dd aria-label="Pending">—</dd></div>
      </dl>
    </div>
  );

  return (
    <>
      <p className="report-total"><strong>{money(result.optimizedUsd)}</strong><span>USD / month optimized</span></p>
      <dl className="cost-totals">
        <div><dt>Current monthly spend</dt><dd>{money(result.monthlyUsd)}</dd></div>
        <div><dt>Estimated monthly savings</dt><dd>{money(result.monthlySavings)} ({result.savingsPercent.toFixed(2)}%)</dd></div>
        <div><dt>Estimated annual savings</dt><dd>{money(result.annualSavings)}</dd></div>
      </dl>
      <p className="report-cta">
        {result.monthlySavings.isNegative()
          ? "Meeting the selected requirements increases estimated spend."
          : result.monthlySavings.gt(1_000)
          ? "This workload may be a fit for Meterline’s committed API capacity."
          : result.monthlySavings.lt(50)
            ? "Estimated savings are modest at this volume. Recheck when usage or prices change."
            : "Review the model options and assumptions before switching."}
      </p>
      <p className="price-note">
        Standard text rates checked <time dateTime={pricingCheckedOn}>{pricingDate.format(new Date(pricingCheckedOn))}</time>.
        {" "}Includes modeled discounts. Excludes taxes and tool fees.
      </p>
    </>
  );
}

export function ReportDetails({ result }: { result: Report }) {
  const levers = Object.entries(leverNames) as [keyof Report["savings"], string][];
  const largestLever = Math.max(...Object.values(result.savings).map((value) => value.abs().toNumber()));
  return (
    <section className="report-details" aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading">Where the savings come from</h2>
      <div className="savings-panel">
        <ul className="lever-list" aria-label="Estimated monthly savings by lever">
          {levers.map(([id, label]) => (
            <li key={id}>
              <span>{label}</span>
              <span className="lever-track" aria-hidden="true"><span style={{ width: `${largestLever > 0 ? 100 * result.savings[id].abs().toNumber() / largestLever : 0}%` }} /></span>
              <strong>{money(result.savings[id])}</strong>
            </li>
          ))}
        </ul>
        <p>Meterline committed capacity could add <strong>{money(result.committedSavings)}/month</strong> at the assumed {committedDiscount * 100}% discount on the remaining projected spend.</p>
      </div>
      {result.lines.map((line, index) => (
        <article className="line-detail" key={line.workload.id}>
          <h3>Workload {index + 1} <span>({tasks[line.workload.task]})</span></h3>
          <p className="line-price">
            <a href={line.model.pricingUrl} target="_blank" rel="noreferrer">{line.model.name}</a>
            {" · "}{money(line.monthlyUsd)} → <strong>{money(line.chosen.monthlyUsd)} / month</strong>
            {" · "}{money(line.monthlySavings.abs())} {line.monthlySavings.isNegative() ? "more per month" : "saved"}
          </p>
          <p>{recommendation(line)}</p>
          <dl className="line-levers">
            {levers.filter(([id]) => !line.savings[id].isZero()).map(([id, label]) => (
              <div key={id}><dt>{label}</dt><dd>{money(line.savings[id])}</dd></div>
            ))}
          </dl>
          {line.route && line.chosen.kind !== "route" && (
            <p className="alternative-route">Route {line.route.allocations[1].requests.toFixed(0)} requests to {line.route.model.name} for a projected {money(line.route.monthlyUsd)} per month.</p>
          )}
          <h4>Switch options</h4>
          {line.options.length ? (
            <Table aria-label="Eligible switch options">
              <thead><tr><TableHead>Model</TableHead><TableHead>Task fit</TableHead><TableHead>Monthly estimate</TableHead></tr></thead>
              <tbody>
                {line.options.map((option) => (
                  <tr key={option.model.id}>
                    <TableCell>
                      <a href={option.model.pricingUrl} target="_blank" rel="noreferrer">{option.model.name}</a>
                      <span className="comparison-note">{tradeOff(line, option.tier)}</span>
                    </TableCell>
                    <TableCell>{tierNames[option.tier]}</TableCell>
                    <TableCell>{money(option.monthlyUsd)}</TableCell>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p>No alternate models meet the chosen tier and token limits.</p>}
        </article>
      ))}
      <details className="report-method">
        <summary>How the estimate works</summary>
        <p>Compare keeping the model, switching and routing. For requests that can wait, use batch when it beats synchronous processing. Apply cache savings to batch rates only where the provider publishes a combined discount.</p>
        <p>We assume {cacheHitShare * 100}% hits on eligible prefixes and default write retention. The worksheet can’t verify DeepSeek’s persisted cache units, so direct DeepSeek quotes use peak uncached rates. The baseline uses uncached standard text rates.</p>
        <p>Routing assumes the easiest {routingPercent}% can be identified and evaluated separately. The estimate uses the same token averages across models. Annual savings assume constant volume and rates.</p>
      </details>
    </section>
  );
}
