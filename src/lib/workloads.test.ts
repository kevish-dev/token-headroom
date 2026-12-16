import { describe, expect, it } from "vitest";
import { emptyWorkload, workloadFormSchema } from "./workloads";

const draft = {
  ...emptyWorkload("00000000-0000-4000-8000-000000000001"),
  provider: "OpenAI",
  modelId: "gpt-6.2-sol",
  monthlyRequests: "40000",
  inputTokens: "1.5",
  outputTokens: "0",
};

describe("workload form validation", () => {
  it("accepts decimal averages and explicit zeros", () => {
    expect(workloadFormSchema.parse([draft])[0]).toMatchObject({ inputTokens: 1.5, outputTokens: 0, batchableShare: 0 });
  });

  it.each([
    { modelId: "unlisted-model" },
    { monthlyRequests: "" },
    { monthlyRequests: "1.5" },
    { inputTokens: "0", outputTokens: "0" },
    { repeatedPrefix: "110" },
  ])("rejects invalid edits %j", (overrides) => {
    expect(workloadFormSchema.safeParse([{ ...draft, ...overrides }]).success).toBe(false);
  });
});
