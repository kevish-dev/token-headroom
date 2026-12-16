import Decimal from "decimal.js";
import { getModel, ratesFor } from "./catalog";
import type { Workload } from "./workloads";

export const Amount = Decimal.clone({ precision: 80 });

export function tokenCost(tokens: Decimal.Value, dollarsPerMillion: Decimal.Value) {
  return new Amount(tokens).times(dollarsPerMillion).div(1_000_000);
}

export function baselineLine(workload: Workload) {
  const model = getModel(workload.modelId);
  const rates = ratesFor(model, workload.inputTokens);
  const inputTokens = new Amount(workload.monthlyRequests).times(workload.inputTokens);
  const outputTokens = new Amount(workload.monthlyRequests).times(workload.outputTokens);
  const inputUsd = tokenCost(inputTokens, rates.inputUsdPerMillion);
  const outputUsd = tokenCost(outputTokens, rates.outputUsdPerMillion);
  return { workload, model, inputTokens, outputTokens, inputUsd, outputUsd, monthlyUsd: inputUsd.plus(outputUsd) };
}

export function sumAmounts(values: readonly Decimal[]) {
  return values.reduce((total, value) => total.plus(value), new Amount(0));
}

export function estimateBaseline(workloads: readonly Workload[]) {
  const lines = workloads.map(baselineLine);
  const inputUsd = sumAmounts(lines.map((line) => line.inputUsd));
  const outputUsd = sumAmounts(lines.map((line) => line.outputUsd));
  return { lines, inputUsd, outputUsd, monthlyUsd: inputUsd.plus(outputUsd) };
}
