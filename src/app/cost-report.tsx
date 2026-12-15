import type { estimateBaseline } from "@/lib/cost";
import { pricingCheckedOn } from "@/lib/catalog";
import { tasks } from "@/lib/workloads";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const pricingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function money(amount: number) {
  return amount > 0 && amount < .01 ? "<$0.01" : dollars.format(amount);
}

export function CostReport({ result }: { result: ReturnType<typeof estimateBaseline> | null }) {
  if (!result) return <p>Calculate spend to see your monthly baseline.</p>;

  return (
    <>
      <p className="report-total"><strong>{money(result.monthlyUsd)}</strong><span>USD / month</span></p>
      <div className="spend-bar" aria-hidden="true">
        <div style={{ width: `${100 * result.inputUsd / result.monthlyUsd}%` }} />
      </div>
      <dl className="cost-totals">
        <div><dt>Input tokens</dt><dd>{money(result.inputUsd)}</dd></div>
        <div><dt>Output tokens</dt><dd>{money(result.outputUsd)}</dd></div>
      </dl>
      <ol className="report-lines" aria-label="Monthly cost by workload">
        {result.lines.map((line, index) => (
          <li key={line.workload.id}>
            <div>
              <a href={line.model.pricingUrl} target="_blank" rel="noreferrer" aria-label={`${line.model.name} pricing (opens in a new tab)`}>{line.model.name}</a>
              <span>Workload {index + 1} · {tasks[line.workload.task]}</span>
            </div>
            <strong>{money(line.monthlyUsd)}</strong>
          </li>
        ))}
      </ol>
      <p className="price-note">Standard text rates checked <time dateTime={pricingCheckedOn}>{pricingDate.format(new Date(pricingCheckedOn))}</time>. OpenAI uses short-context rates. Excludes discounts, tools, and taxes.</p>
    </>
  );
}
