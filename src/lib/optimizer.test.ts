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
