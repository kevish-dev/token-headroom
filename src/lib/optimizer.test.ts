import { expect, it } from "vitest";
import { extractionToDraft, intakeResultSchema } from "./intake";
import { optimizeWorkloads } from "./optimizer";
import { emptyWorkload, worksheetSchema, type Workload } from "./workloads";

it("prices equivalent manual and reviewed rows identically without stacking cache and batch discounts", () => {
  const id = crypto.randomUUID();
  const manual = {
    ...emptyWorkload(id), provider: "Groq", modelId: "groq-gpt-oss-20b",
    monthlyRequests: "1000", inputTokens: "2000", outputTokens: "3000",
    repeatedPrefix: "100", batchableShare: "100", quality: "cheapest",
  };
  const result = intakeResultSchema.parse({ workloads: [{
    provider: "Groq", modelId: "groq-gpt-oss-20b", task: "chat", quality: "cheapest",
    monthlyRequests: 1000, inputTokens: 2000, outputTokens: 3000, repeatedPrefix: 100,
    batchableShare: 100, inferredFields: ["task"],
  }] });
  const reviewed = { ...extractionToDraft(result.workloads[0], id), reviewed: true };
  const validated = worksheetSchema.parse({ workloads: [reviewed] }).workloads;
  expect(validated).toEqual(worksheetSchema.parse({ workloads: [manual] }).workloads);

  const estimate = optimizeWorkloads(validated, { allowFullSwitch: false, requiredCapabilities: ["cache", "batch"] });
  expect(estimate.monthlyUsd.eq(1.42)).toBe(true);
  expect(estimate.savings.batch.eq(0.71)).toBe(true);
  expect(estimate.savings.cache.eq(0)).toBe(true);
  expect(estimate.optimizedUsd.eq(0.71)).toBe(true);
});

it("attributes cache savings to the batch price when both discounts apply", () => {
  // High-quality extraction keeps the candidate set to models supported by that benchmark.
  const row = {
    ...emptyWorkload(crypto.randomUUID()), provider: "Google", modelId: "gemini-4-hydrogen",
    task: "classification", quality: "frontier", monthlyRequests: "1000",
    inputTokens: "5000", outputTokens: "0", repeatedPrefix: "100", batchableShare: "100",
  };
  const report = optimizeWorkloads(worksheetSchema.parse({ workloads: [row] }).workloads);
  expect(report.lines[0].chosen.kind).toBe("keep");
  // Five million tokens at $1.50. The 80% hit share saves $0.75 - $0.0375 per million.
  expect(report.monthlyUsd.eq(7.5)).toBe(true);
  expect(report.savings.batch.eq(3.75)).toBe(true);
  expect(report.savings.cache.eq(2.85)).toBe(true);
  expect(report.optimizedUsd.eq(0.90)).toBe(true);
  expect(report.monthlySavings.eq(report.savings.batch.plus(report.savings.cache))).toBe(true);
});

const example: Workload = {
  id: "00000000-0000-4000-8000-000000000001",
  provider: "OpenAI", modelId: "gpt-6.3-astra", task: "code", quality: "frontier",
  monthlyRequests: 1_000, inputTokens: 2_000, outputTokens: 100, repeatedPrefix: 0, batchableShare: 0,
};

it("ranks alternatives deterministically and restricts switches to qualified models", () => {
  const first = optimizeWorkloads([example]);
  expect(first.lines[0].chosen.kind).toBe("switch");
  expect(first.lines[0].options).toHaveLength(3);
  expect(first.lines[0].options.every(({ model, tier }) => !model.preview && tier === 3)).toBe(true);
  expect(first.savings.downgrade.eq(first.monthlySavings)).toBe(true);
  expect(first.savings.routing.isZero()).toBe(true);
  expect(JSON.stringify(optimizeWorkloads([example]))).toBe(JSON.stringify(first));
});

it("routes at most 25% to a qualifying model when full migration is disabled", () => {
  const report = optimizeWorkloads([{ ...example, monthlyRequests: 1003 }], { allowFullSwitch: false });
  const { chosen, options } = report.lines[0];
  expect(chosen.kind).toBe("route");
  expect(options.find((option) => option.model.id === chosen.model.id)?.tier).toBe(3);
  expect(chosen.allocations.map(({ requests }) => requests.toString())).toEqual(["753", "250"]);
  expect(report.savings.routing.eq(report.monthlySavings)).toBe(true);
  expect(report.savings.downgrade.isZero()).toBe(true);
  expect(optimizeWorkloads([{ ...example, monthlyRequests: 3 }], { allowFullSwitch: false }).lines[0].route).toBeUndefined();
});

it("prices an eligible cache hit scenario and makes no claim below the prefix threshold", () => {
  const row = { ...example, modelId: "gpt-6.1-terra" as const, monthlyRequests: 3, inputTokens: 1_024, outputTokens: 0 };
  const cached = optimizeWorkloads([{ ...row, repeatedPrefix: 100 }], { allowFullSwitch: false });
  expect(cached.lines[0].chosen.kind).toBe("keep");
  // Each million prefix tokens costs $0.29 at the assumed hit rate:
  // 80% at $0.05 per million and 20% at the $1.25 write rate.
  expect(cached.savings.cache.toString()).toBe("0.00218112");
  const short = optimizeWorkloads([{ ...row, inputTokens: 1_023, repeatedPrefix: 100 }], { allowFullSwitch: false });
  expect(short.savings.cache.isZero()).toBe(true);
});

it("filters by context and required capabilities and handles an unresolved workload", () => {
  const row = { ...example, provider: "DeepSeek" as const, modelId: "deepseek-v4-pro" as const, inputTokens: 700_000, outputTokens: 250_000 };
  const report = optimizeWorkloads([row], { requiredCapabilities: ["batch"] });
  expect(report.lines[0].options).toHaveLength(0);
  expect(report.lines[0].chosen.kind).toBe("unresolved");
  expect(report.monthlySavings.isZero()).toBe(true);
  expect(report.committedSavings.isZero()).toBe(true);
});

it("reports an increased cost when eligibility requires a more expensive replacement", () => {
  const row = { ...example, provider: "Groq" as const, modelId: "groq-gpt-oss-20b" as const };
  const report = optimizeWorkloads([row]);
  expect(report.lines[0].chosen.kind).toBe("switch");
  expect(report.lines[0].route).toBeUndefined();
  expect(report.monthlySavings.isNegative()).toBe(true);
  expect(report.savings.downgrade.eq(report.monthlySavings)).toBe(true);
});

it("uses peak DeepSeek rates without projecting a cache hit from an unverified prefix", () => {
  const row = { ...example, provider: "DeepSeek" as const, modelId: "deepseek-flash" as const, quality: "cheapest" as const, repeatedPrefix: 100, batchableShare: 100 };
  const report = optimizeWorkloads([row], { allowFullSwitch: false });
  expect(report.monthlyUsd.eq("0.72")).toBe(true);
  expect(report.lines[0].chosen.allocations[0].reusablePrefixTokens).toBe(0);
});

it("applies commitment once to remaining eligible spend and reconciles both totals", () => {
  const report = optimizeWorkloads([example, {
    ...example, id: "00000000-0000-4000-8000-000000000002", batchableShare: 50, repeatedPrefix: 100,
  }]);
  expect(report.committedSavings.eq(report.optimizedUsd.times("0.2"))).toBe(true);
  const combined = report.withCommittedCapacity;
  expect(combined.monthlySavings.eq(report.monthlyUsd.minus(combined.optimizedUsd))).toBe(true);
  expect(combined.annualSavings.eq(combined.monthlySavings.times(12))).toBe(true);
  expect(Object.values(report.strategySavings).reduce((sum, value) => sum.plus(value)).eq(combined.monthlySavings)).toBe(true);
});

it("rejects duplicate IDs, inconsistent models and zero-token workloads", () => {
  expect(() => optimizeWorkloads([example, example])).toThrow();
  expect(() => optimizeWorkloads([{ ...example, provider: "Groq" }])).toThrow();
  expect(() => optimizeWorkloads([{ ...example, inputTokens: 0, outputTokens: 0 }])).toThrow();
});
