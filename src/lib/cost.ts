import { findModel, ratesFor } from "./catalog";
import type { Workload } from "./workloads";

const tokensPerMillion = 1_000_000;

export function estimateBaseline(workloads: Workload[]) {
  const lines = workloads.map((workload) => {
    const model = findModel(workload.modelId);
    if (!model) throw new Error(`No listed price for ${workload.modelId}`);

    const rates = ratesFor(model, workload.inputTokens);
    const inputTokens = workload.monthlyRequests * workload.inputTokens;
    const outputTokens = workload.monthlyRequests * workload.outputTokens;
    const inputUsd = inputTokens * rates.inputUsdPerMillion / tokensPerMillion;
    const outputUsd = outputTokens * rates.outputUsdPerMillion / tokensPerMillion;

    return { workload, model, inputTokens, outputTokens, inputUsd, outputUsd, monthlyUsd: inputUsd + outputUsd };
  });

  const inputUsd = lines.reduce((total, line) => total + line.inputUsd, 0);
  const outputUsd = lines.reduce((total, line) => total + line.outputUsd, 0);

  return { lines, inputUsd, outputUsd, monthlyUsd: inputUsd + outputUsd };
}
