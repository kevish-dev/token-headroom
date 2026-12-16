import { batchRatesFor, cacheableTokens, catalog, fitsModel, meetsQuality, ratesFor, type PricedModel, type Rates } from "./catalog";
import { estimateBaseline, tokenCost } from "./cost";
import { minimumTier, tierFor } from "./model-tiers";
import type { Workload } from "./workloads";

export const routingShare = 0.25;
export const cacheHitShare = 0.8;
export const committedDiscount = 0.2;

export const leverNames = {
  downgrade: "Model switch",
  routing: "Routing",
  batch: "Batch pricing",
  cache: "Prompt caching",
} as const;

type Lever = keyof typeof leverNames;
type Allocation = { model: PricedModel; requests: number };

function cacheSaving(rates: Rates, tokens: number) {
  if (rates.cacheRead === undefined || !tokens) return 0;
  const average = cacheHitShare * rates.cacheRead +
    (1 - cacheHitShare) * (rates.cacheWrite ?? rates.inputUsdPerMillion);
  return tokenCost(tokens, Math.max(0, rates.inputUsdPerMillion - average));
}

function estimateAllocation(workload: Workload, { model, requests }: Allocation) {
  const rates = ratesFor(model, workload.inputTokens);
  const prefix = workload.inputTokens * workload.repeatedPrefix / 100;
  // Scenario assumption for DeepSeek: the repeated prefix became a complete persisted unit.
  const reusableTokens = cacheableTokens(model, prefix, true);
  const listPerRequest = tokenCost(workload.inputTokens, rates.inputUsdPerMillion) +
    tokenCost(workload.outputTokens, rates.outputUsdPerMillion);
  const cachePerRequest = cacheSaving(rates, reusableTokens);
  const batchRates = batchRatesFor(model, workload.inputTokens);
  const batchList = batchRates
    ? tokenCost(workload.inputTokens, batchRates.inputUsdPerMillion) +
      tokenCost(workload.outputTokens, batchRates.outputUsdPerMillion)
    : listPerRequest;
  const batchPerRequest = listPerRequest - batchList;
  // Only providers with a documented combined rate can earn this second saving.
  // It is measured against the discounted batch input rate, never against full list twice.
  const cacheInBatch = batchRates ? cacheSaving(batchRates, reusableTokens) : 0;
  const batched = batchPerRequest + cacheInBatch > cachePerRequest
    ? requests * workload.batchableShare / 100 : 0;
  const batch = batched * batchPerRequest;
  const cache = (requests - batched) * cachePerRequest + batched * cacheInBatch;
  const listUsd = requests * listPerRequest;

  return { listUsd, batch, cache, monthlyUsd: Math.max(0, listUsd - batch - cache) };
}

type Plan = ReturnType<typeof estimateAllocation> & {
  kind: "keep" | "switch" | "route";
  model: PricedModel;
};

function comparePlans(a: { monthlyUsd: number }, b: { monthlyUsd: number }) {
  return a.monthlyUsd - b.monthlyUsd;
}

export function optimizeWorkloads(workloads: Workload[]) {
  const baseline = estimateBaseline(workloads);
  const lines = baseline.lines.map((line) => {
    const { workload, model: current } = line;
    const required = minimumTier[workload.quality];
    const requests = workload.monthlyRequests;
    const currentTier = tierFor(current.id, workload.task);
    const keep = estimateAllocation(workload, { model: current, requests });
    const candidates = catalog
      .filter((model) => model.id !== current.id && !model.preview && fitsModel(model, workload.inputTokens, workload.outputTokens))
      .map((model) => ({ ...estimateAllocation(workload, { model, requests }), model, tier: tierFor(model.id, workload.task) }));
    const options = candidates.filter(({ model }) => meetsQuality(model, workload.task, workload.quality)).sort(comparePlans);
    const plans: Plan[] = [{ kind: "keep", model: current, ...keep }];
    for (const option of options) {
      if (option.listUsd <= line.monthlyUsd) plans.push({ kind: "switch", ...option });
    }

    // A lower tier can serve an easy subset of a non-frontier language workload after evaluation.
    const boundedTask = workload.task === "classification" || workload.task === "chat" || workload.task === "summarisation";
    const easyMinimum = required === 2 && boundedTask ? 1 : required;
    const routes: Plan[] = [];
    if (currentTier >= required) {
      const routedRequests = requests * routingShare;
      const primary = estimateAllocation(workload, { model: current, requests: requests - routedRequests });
      for (const option of candidates) {
        if (option.tier < easyMinimum || option.listUsd >= line.monthlyUsd) continue;
        const secondary = estimateAllocation(workload, { model: option.model, requests: routedRequests });
        routes.push({
          kind: "route", model: option.model, listUsd: primary.listUsd + secondary.listUsd,
          batch: primary.batch + secondary.batch, cache: primary.cache + secondary.cache,
          monthlyUsd: primary.monthlyUsd + secondary.monthlyUsd,
        });
      }
    }
    const route = routes.sort(comparePlans)[0];
    if (route) plans.push(route);

    const chosen = plans.sort(comparePlans)[0];
    const modelSaving = Math.max(0, line.monthlyUsd - chosen.listUsd);
    const savings: Record<Lever, number> = {
      downgrade: chosen.kind === "switch" ? modelSaving : 0,
      routing: chosen.kind === "route" ? modelSaving : 0,
      batch: chosen.batch,
      cache: chosen.cache,
    };
    return { ...line, currentTier, chosen, route, savings, options: options.slice(0, 3) };
  });

  const savings = { downgrade: 0, routing: 0, batch: 0, cache: 0 };
  for (const line of lines) {
    for (const lever of Object.keys(savings) as Lever[]) savings[lever] += line.savings[lever];
  }
  const optimizedUsd = lines.reduce((total, line) => total + line.chosen.monthlyUsd, 0);
  const monthlySavings = Math.max(0, baseline.monthlyUsd - optimizedUsd);
  return {
    ...baseline, lines, savings, optimizedUsd, monthlySavings, annualSavings: monthlySavings * 12,
    committedSavings: optimizedUsd * committedDiscount,
  };
}
