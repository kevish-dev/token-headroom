import type Decimal from "decimal.js";
import { cacheableTokens, eligibleModels, fitsModel, meetsQuality, pricingCheckedOn, ratesFor, tierFor, type PricedModel } from "./catalog";
import { Amount, estimateBaseline, sumAmounts, tokenCost } from "./cost";
import { workloadsSchema, type Workload } from "./workloads";

export const routingShare = 0.25;
export const cacheHitShare = 0.8;
export const committedDiscount = 0.2;
const reportAssumptions = { routingShare, cacheHitShare, committedDiscount } as const;
export const optimizationCapabilities = ["cache", "batch"] as const;

export const leverNames = {
  downgrade: "Model switch",
  routing: "Routing",
  batch: "Batch pricing",
  cache: "Prompt caching",
} as const;

type Lever = keyof typeof leverNames;
export type OptimizationOptions = {
  allowFullSwitch?: boolean;
  requiredCapabilities?: readonly (typeof optimizationCapabilities)[number][];
};

const zero = new Amount(0);

function estimateAllocation(workload: Workload, model: PricedModel, requests: Decimal) {
  const rates = ratesFor(model, workload.inputTokens);
  const prefix = new Amount(workload.inputTokens).times(workload.repeatedPrefix).div(100).floor();
  // The current worksheet has no evidence of a complete persisted DeepSeek cache unit.
  const reusable = cacheableTokens(model, prefix.toNumber());
  const input = tokenCost(workload.inputTokens, rates.inputUsdPerMillion);
  const output = tokenCost(workload.outputTokens, rates.outputUsdPerMillion);
  const list = input.plus(output);
  const expectedCacheRate = rates.cacheRead === undefined ? null
    : new Amount(rates.cacheRead).times(cacheHitShare).plus(
      new Amount(rates.cacheWrite ?? rates.inputUsdPerMillion).times(new Amount(1).minus(cacheHitShare)),
    );
  const cachePerRequest = expectedCacheRate === null ? zero
    : tokenCost(reusable, Amount.max(0, new Amount(rates.inputUsdPerMillion).minus(expectedCacheRate)));

  const multiplier = model.batch?.multiplier ?? 1;
  const batchPerRequest = list.times(new Amount(1).minus(multiplier));
  const cacheInBatch = model.batch?.cache === "combined" ? cachePerRequest.times(multiplier) : zero;
  const batchedRequests = batchPerRequest.plus(cacheInBatch).gt(cachePerRequest)
    ? requests.times(workload.batchableShare).div(100) : zero;
  const batch = batchedRequests.times(batchPerRequest);
  const cache = requests.minus(batchedRequests).times(cachePerRequest).plus(batchedRequests.times(cacheInBatch));
  const listUsd = requests.times(list);

  return { model, requests, batchedRequests, reusablePrefixTokens: reusable, listUsd, batch, cache, monthlyUsd: listUsd.minus(batch).minus(cache) };
}

type Allocation = ReturnType<typeof estimateAllocation>;
type Plan = ReturnType<typeof pricePlan>;

function pricePlan(kind: "keep" | "switch" | "route" | "unresolved", model: PricedModel, allocations: Allocation[]) {
  const listUsd = sumAmounts(allocations.map((entry) => entry.listUsd));
  const batch = sumAmounts(allocations.map((entry) => entry.batch));
  const cache = sumAmounts(allocations.map((entry) => entry.cache));
  return { kind, model, allocations, listUsd, batch, cache, monthlyUsd: listUsd.minus(batch).minus(cache) };
}

function byCost(a: Plan, b: Plan) {
  // Stable sort retains keep before route before switch on ties.
  return a.monthlyUsd.comparedTo(b.monthlyUsd);
}

function percent(saved: Decimal, baseline: Decimal) {
  return baseline.isZero() ? zero : saved.times(100).div(baseline).toDecimalPlaces(8);
}

export function optimizeWorkloads(workloads: readonly Workload[], options: OptimizationOptions = {}) {
  const baseline = estimateBaseline(workloadsSchema.parse(workloads));
  const lines = baseline.lines.map((line) => {
    const { workload, model: current } = line;
    const requests = new Amount(workload.monthlyRequests);
    const supports = (model: PricedModel) => options.requiredCapabilities?.every((key) => model[key] !== null) ?? true;
    const currentTier = tierFor(current.id, workload.task);
    const currentEligible = meetsQuality(current, workload.task, workload.quality) && supports(current);
    const candidates = eligibleModels(workload.task, workload.quality)
      .filter((model) => model.id !== current.id && supports(model) && fitsModel(model, workload.inputTokens, workload.outputTokens));
    const alternatives = candidates.map((model) => ({
      ...pricePlan("switch", model, [estimateAllocation(workload, model, requests)]),
      tier: tierFor(model.id, workload.task),
    })).sort(byCost);

    const plans: Plan[] = [];
    let route: Plan | undefined;
    if (currentEligible) {
      plans.push(pricePlan("keep", current, [estimateAllocation(workload, current, requests)]));
      const routed = requests.times(routingShare).floor();
      if (routed.gt(0)) {
        const primary = estimateAllocation(workload, current, requests.minus(routed));
        const cheaper = candidates.map((model) => pricePlan("route", model, [
          primary, estimateAllocation(workload, model, routed),
        ])).sort(byCost)[0];
        if (cheaper?.monthlyUsd.lt(plans[0].monthlyUsd)) {
          route = cheaper;
          plans.push(route);
        }
      }
    }
    if (options.allowFullSwitch !== false) plans.push(...alternatives);

    const chosen = plans.sort(byCost)[0] ?? pricePlan("unresolved", current, [
      estimateAllocation({ ...workload, repeatedPrefix: 0, batchableShare: 0 }, current, requests),
    ]);
    const modelSaving = line.monthlyUsd.minus(chosen.listUsd);
    const savings = {
      downgrade: chosen.kind === "switch" ? modelSaving : zero,
      routing: chosen.kind === "route" ? modelSaving : zero,
      batch: chosen.batch,
      cache: chosen.cache,
    };
    const monthlySavings = line.monthlyUsd.minus(chosen.monthlyUsd);
    const committedSavings = chosen.kind === "unresolved" ? zero : chosen.monthlyUsd.times(committedDiscount);
    return {
      ...line, currentTier, chosen, route, savings, monthlySavings, annualSavings: monthlySavings.times(12),
      savingsPercent: percent(monthlySavings, line.monthlyUsd), committedSavings,
      strategySavings: { ...savings, committed: committedSavings },
      optimizedUsd: chosen.monthlyUsd, options: alternatives.slice(0, 3),
    };
  });

  const levers = Object.keys(leverNames) as Lever[];
  const savings = Object.fromEntries(levers.map((key) => [key, sumAmounts(lines.map((line) => line.savings[key]))])) as Record<Lever, Decimal>;
  const optimizedUsd = sumAmounts(lines.map((line) => line.optimizedUsd));
  const monthlySavings = baseline.monthlyUsd.minus(optimizedUsd);
  const committedSavings = sumAmounts(lines.map((line) => line.committedSavings));
  const committedMonthlySavings = monthlySavings.plus(committedSavings);
  return {
    ...baseline, pricingCheckedOn, reportAssumptions, lines, savings, optimizedUsd, monthlySavings,
    annualSavings: monthlySavings.times(12), savingsPercent: percent(monthlySavings, baseline.monthlyUsd),
    committedSavings, strategySavings: { ...savings, committed: committedSavings },
    withCommittedCapacity: {
      optimizedUsd: optimizedUsd.minus(committedSavings),
      monthlySavings: committedMonthlySavings,
      annualSavings: committedMonthlySavings.times(12),
      savingsPercent: percent(committedMonthlySavings, baseline.monthlyUsd),
    },
  };
}
