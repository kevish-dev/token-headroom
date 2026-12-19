import { findModel } from "@/lib/catalog";
import { tierNames } from "@/lib/registry/schema";
import { leverNames } from "@/lib/optimizer";
import type { DashboardReport } from "@/lib/report-snapshot";
import { qualityRequirements, tasks } from "@/lib/workloads";
import { Table, TableCell, TableHead } from "../comparison-table";
import { count, money } from "./format";

type Line = DashboardReport["lines"][number];

function modelLink(model: Line["model"]) {
  const source = findModel(model.id)?.pricingUrl;
  return source
    ? <a className="result-link" href={source} target="_blank" rel="noreferrer">{model.name}</a>
    : model.name;
}

function recommendation(line: Line) {
  switch (line.chosen.kind) {
    case "unresolved":
      return "No plan meets the selected requirements. This workload stays at baseline in the estimate.";
    case "route":
      return `Keep ${line.model.name} on the remaining traffic and evaluate ${line.chosen.model.name} on the routed requests.`;
    case "switch":
      return `Evaluate a switch to ${line.chosen.model.name}. It met the selected task tier and token limits in the registry.`;
    case "keep":
      return Number(line.savings.batch) || Number(line.savings.cache)
        ? `Keep ${line.model.name} and apply the eligible batch or cache savings below.`
        : `Keep ${line.model.name}. The engine found no lower-cost eligible plan.`;
  }
}

export function WorkloadResults({ lines }: { lines: DashboardReport["lines"] }) {
  return (
    <section aria-labelledby="workload-results-heading" className="grid gap-4">
      <h3 id="workload-results-heading">Workload recommendations</h3>
      {lines.map((line, index) => (
        <article className="result-card" key={line.workload.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4>Workload {index + 1} · {tasks[line.workload.task]}</h4>
            <span className="result-chip">{qualityRequirements[line.workload.quality]}</span>
          </div>
          <p>{modelLink(line.model)} · {count.format(line.workload.monthlyRequests)} requests/month</p>
          <p>{recommendation(line)}</p>
          <dl className="result-ledger mt-4">
            <div><dt>Current monthly cost</dt><dd>{money(line.monthlyUsd)}</dd></div>
            <div><dt>Current input cost</dt><dd>{money(line.inputUsd)}</dd></div>
            <div><dt>Current output cost</dt><dd>{money(line.outputUsd)}</dd></div>
            <div><dt>Optimized monthly cost</dt><dd>{money(line.chosen.monthlyUsd)}</dd></div>
            <div><dt>Monthly savings</dt><dd>{money(line.monthlySavings)}</dd></div>
            {Object.entries(leverNames).map(([key, label]) => {
              const value = line.savings[key as keyof typeof leverNames];
              return Number(value) !== 0 && <div key={key}><dt>{label}</dt><dd>{money(value)}</dd></div>;
            })}
          </dl>
          {line.chosen.kind !== "unresolved" && (
            <ul className="result-allocation">
              {line.chosen.allocations.map((entry) => (
                <li key={entry.model.id}>{entry.model.name} · {count.format(Number(entry.requests))} requests
                  {Number(entry.batchedRequests) > 0 && <> ({count.format(Number(entry.batchedRequests))} batched)</>}
                  {" · "}{money(entry.monthlyUsd)}
                </li>
              ))}
            </ul>
          )}
          {line.route && line.chosen.kind !== "route" && <p>Routing option · {money(line.route.monthlyUsd)} projected monthly cost with {line.route.model.name} on the routed share.</p>}
          <h5 className="mt-5 mb-2 font-semibold">Eligible model alternatives</h5>
          {line.options.length ? (
            <Table aria-label={`Alternatives for workload ${index + 1}`}>
              <thead><tr><TableHead>Model</TableHead><TableHead>Task tier</TableHead><TableHead>Monthly estimate</TableHead></tr></thead>
              <tbody>{line.options.map((option) => (
                <tr key={option.model.id}>
                  <TableCell>
                    {modelLink(option.model)}
                    <span className="comparison-note">
                      {option.tier < line.currentTier
                        ? "Lower task tier within your requirement. Validate on representative inputs."
                        : option.tier > line.currentTier
                          ? "Higher benchmark tier. Check migration effort and compatibility."
                          : "Same benchmark tier. Compare prompt and tool behavior."}
                    </span>
                  </TableCell>
                  <TableCell>{tierNames[option.tier]}</TableCell>
                  <TableCell>{money(option.monthlyUsd)}</TableCell>
                </tr>
              ))}</tbody>
            </Table>
          ) : <p>No other registered model meets this workload’s constraints.</p>}
        </article>
      ))}
    </section>
  );
}
