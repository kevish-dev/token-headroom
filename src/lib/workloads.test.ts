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

  it("rejects empty arrays, duplicate IDs and more than 20 workloads", () => {
    expect(workloadFormSchema.safeParse([]).success).toBe(false);
    expect(workloadFormSchema.safeParse([draft, draft]).success).toBe(false);
    const rows = Array.from({ length: 21 }, () => ({ ...draft, id: crypto.randomUUID() }));
    expect(workloadFormSchema.safeParse(rows).success).toBe(false);
    expect(workloadFormSchema.safeParse(rows.slice(1)).success).toBe(true);
  });

  it.each([
    { modelId: "unlisted-model" },
    { provider: "Groq" },
    { task: "" },
    { quality: "" },
    { batchableShare: "" },
    { outputTokens: "128001" },
    { monthlyRequests: "" },
    { monthlyRequests: "1.5" },
    { inputTokens: "0", outputTokens: "0" },
    { repeatedPrefix: "110" },
  ])("rejects invalid edits %j", (overrides) => {
    expect(workloadFormSchema.safeParse([{ ...draft, ...overrides }]).success).toBe(false);
  });
});
