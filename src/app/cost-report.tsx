import { pricingCheckedOn } from "@/lib/catalog";
import { tierNames } from "@/lib/model-tiers";
import { cacheHitShare, committedDiscount, leverNames, routingShare, type optimizeWorkloads } from "@/lib/optimizer";
import { tasks } from "@/lib/workloads";

type Report = ReturnType<typeof optimizeWorkloads>;

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const pricingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function money(amount: number) {
  if (amount > 1e-9 && amount < .01) return "<$0.01";
  return dollars.format(amount);
}

const routingPercent = routingShare * 100;

function recommendation(line: Report["lines"][number]) {
  if (line.chosen.kind === "route") {
    return `Keep ${line.model.name} for harder requests and evaluate ${line.chosen.model.name} on the easiest ${routingPercent}%.`;
  }
  if (line.chosen.kind === "switch") {
    return `Switch to ${line.chosen.model.name} after a workload evaluation. It meets the selected tier at the lowest modeled cost.`;
  }
  if (line.savings.batch > 0 || line.savings.cache > 0) {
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
  if (!result) return <p>Calculate spend to see your costs and savings.</p>;

  return (
    <>
      <p className="report-total"><strong>{money(result.optimizedUsd)}</strong><span>USD / month optimized</span></p>
      <dl className="cost-totals">
        <div><dt>Current monthly spend</dt><dd>{money(result.monthlyUsd)}</dd></div>
        <div><dt>Estimated monthly savings</dt><dd>{money(result.monthlySavings)}</dd></div>
        <div><dt>Estimated annual savings</dt><dd>{money(result.annualSavings)}</dd></div>
      </dl>
      <p className="report-cta">
        {result.monthlySavings > 1_000
          ? "This workload may be a fit for Meterline’s committed API capacity."
          : result.monthlySavings < 50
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
  const largestLever = Math.max(...Object.values(result.savings));
  return (
    <section className="report-details" aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading">Where the savings come from</h2>
      <div className="savings-panel">
        <ul className="lever-list" aria-label="Estimated monthly savings by lever">
          {levers.map(([id, label]) => (
            <li key={id}>
              <span>{label}</span>
              <span className="lever-track" aria-hidden="true"><span style={{ width: `${largestLever > 0 ? 100 * result.savings[id] / largestLever : 0}%` }} /></span>
              <strong>{money(result.savings[id])}</strong>
            </li>
          ))}
        </ul>
        <p>Meterline committed capacity could add <strong>{money(result.committedSavings)}/month</strong> at the assumed {committedDiscount * 100}% discount on the remaining projected spend.</p>
      </div>
      {result.lines.map((line, index) => (
        <article className="line-detail" key={line.workload.id}>
          <h3>Workload {index + 1} <span>· {tasks[line.workload.task]}</span></h3>
          <p className="line-price">
            <a href={line.model.pricingUrl} target="_blank" rel="noreferrer">{line.model.name}</a>
            {" · "}{money(line.monthlyUsd)} → <strong>{money(line.chosen.monthlyUsd)} / month</strong>
            {" · "}{money(Math.max(0, line.monthlyUsd - line.chosen.monthlyUsd))} saved
          </p>
          <p>{recommendation(line)}</p>
          <dl className="line-levers">
            {levers.filter(([id]) => line.savings[id] > 1e-9).map(([id, label]) => (
              <div key={id}><dt>{label}</dt><dd>{money(line.savings[id])}</dd></div>
            ))}
          </dl>
          {line.route && line.chosen.kind !== "route" && (
            <p className="alternative-route">Routing scenario: {routingPercent}% on {line.route.model.name}, projected {money(line.route.monthlyUsd)} / month.</p>
          )}
          <h4>Switch options</h4>
          {line.options.length ? (
            <ul className="model-options">
              {line.options.map((option) => (
                <li key={option.model.id}>
                  <div><a href={option.model.pricingUrl} target="_blank" rel="noreferrer">{option.model.name}</a><span>{tierNames[option.tier]}</span></div>
                  <strong>{money(option.monthlyUsd)} / mo</strong>
                  <p>{tradeOff(line, option.tier)}</p>
                </li>
              ))}
            </ul>
          ) : <p>No alternate models meet the chosen tier and token limits.</p>}
        </article>
      ))}
      <details className="report-method">
        <summary>How the estimate works</summary>
        <p>Compare keeping the model, switching and routing. For requests that can wait, use batch when it beats synchronous processing. Apply cache savings to batch rates only where the provider publishes a combined discount.</p>
        <p>We assume {cacheHitShare * 100}% hits on eligible prefixes, default write retention and complete persisted prefixes for DeepSeek. DeepSeek uses peak rates when request times are unknown. The baseline uses uncached standard text rates.</p>
        <p>Routing assumes the easiest {routingPercent}% can be identified and evaluated separately. The estimate uses the same token averages across models. Annual savings assume constant volume and rates.</p>
      </details>
    </section>
  );
}
