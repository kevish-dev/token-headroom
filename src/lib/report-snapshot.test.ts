import { expect, it } from "vitest";
import { optimizeWorkloads } from "./optimizer";
import { decodeReport, encodeReport, reportIntent, reportSchema } from "./report-snapshot";
import type { Workload } from "./workloads";

const workload: Workload = {
  id: "00000000-0000-4000-8000-000000000001",
  provider: "OpenAI", modelId: "gpt-6.2-sol", task: "chat", quality: "adequate",
  monthlyRequests: 40_000, inputTokens: 1_500, outputTokens: 500, repeatedPrefix: 0, batchableShare: 0,
};

it("preserves quoted amounts and omits extraneous personal fields from share links", async () => {
  const raw = JSON.parse(JSON.stringify(optimizeWorkloads([workload])));
  const snapshot = reportSchema.parse({ ...raw, email: "private@example.test" });
  const hash = await encodeReport(snapshot);
  expect(await decodeReport(hash)).toEqual(snapshot);
  expect(JSON.stringify(await decodeReport(hash))).not.toContain("private@example.test");
  expect(snapshot.monthlyUsd).toBe("320");
});

it("rejects unreadable links and incompatible response amounts", async () => {
  await expect(decodeReport("not-a-gzip-stream")).rejects.toThrow();
  const raw = JSON.parse(JSON.stringify(optimizeWorkloads([workload])));
  expect(() => reportSchema.parse({ ...raw, monthlyUsd: 320 })).toThrow();
});

it.each([
  ["1000.01", "consultation"], ["1000", "email"], ["50", "email"],
  ["49.99", "price-alert"], ["0", "price-alert"], ["-20", "price-alert"],
])("selects a CTA for %s monthly savings", (savings, intent) => {
  expect(reportIntent(savings)).toBe(intent);
});
