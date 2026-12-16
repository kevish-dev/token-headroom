import { expect, it } from "vitest";
import { extractionToDraft, intakeResultSchema } from "./intake";
import { optimizeWorkloads } from "./optimizer";
import { emptyWorkload, worksheetSchema } from "./workloads";

it("prices equivalent manual and reviewed rows identically without stacking cache and batch discounts", () => {
  const id = crypto.randomUUID();
  const manual = {
    ...emptyWorkload(id), provider: "Groq", modelId: "groq-gpt-oss-20b",
    monthlyRequests: "1000", inputTokens: "2000", outputTokens: "1000",
    repeatedPrefix: "100", batchableShare: "100", quality: "frontier",
  };
  const result = intakeResultSchema.parse({ workloads: [{
    provider: "Groq", modelId: "groq-gpt-oss-20b", task: "chat", quality: "frontier",
    monthlyRequests: 1000, inputTokens: 2000, outputTokens: 1000, repeatedPrefix: 100,
    batchableShare: 100, inferredFields: ["task"],
  }] });
  const reviewed = { ...extractionToDraft(result.workloads[0], id), reviewed: true };
  const validated = worksheetSchema.parse({ workloads: [reviewed] }).workloads;
  expect(validated).toEqual(worksheetSchema.parse({ workloads: [manual] }).workloads);

  const estimate = optimizeWorkloads(validated);
  expect(estimate.monthlyUsd).toBeCloseTo(0.70);
  expect(estimate.savings.batch).toBeCloseTo(0.35);
  expect(estimate.savings.cache).toBe(0);
  expect(estimate.optimizedUsd).toBeCloseTo(0.35);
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
  expect(report.monthlyUsd).toBeCloseTo(7.5);
  expect(report.savings.batch).toBeCloseTo(3.75);
  expect(report.savings.cache).toBeCloseTo(2.85);
  expect(report.optimizedUsd).toBeCloseTo(0.90);
  expect(report.monthlySavings).toBeCloseTo(report.savings.batch + report.savings.cache);
});
