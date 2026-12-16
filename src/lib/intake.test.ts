import { describe, expect, it } from "vitest";
import { extractionToDraft, intakeResultSchema, type IntakeResult } from "./intake";
import { duplicateWorkload, workloadFormSchema } from "./workloads";

const line: IntakeResult["workloads"][number] = {
  provider: "Groq", modelId: "groq-gpt-oss-20b", monthlyRequests: 40_000,
  inputTokens: 1500, outputTokens: 500, task: "chat", quality: "adequate",
  repeatedPrefix: 60, batchableShare: 0, inferredFields: ["monthlyRequests"],
};

describe("extracted workloads", () => {
  it("distinguishes omitted values from confirmed zero, and marks a derived provider", () => {
    const row = extractionToDraft({
      ...line, provider: null, task: null, quality: null, repeatedPrefix: null,
      inferredFields: ["task", "monthlyRequests"],
    }, crypto.randomUUID());
    expect(row).toMatchObject({
      provider: "Groq", task: "", quality: "", repeatedPrefix: "", batchableShare: "0",
      inferredFields: ["monthlyRequests", "provider"], reviewed: false, source: "ai",
    });
    expect(workloadFormSchema.safeParse([{ ...row, reviewed: true }]).success).toBe(false);
  });

  it("requires review even without inferences and strips all UI metadata before handoff", () => {
    const row = extractionToDraft({ ...line, inferredFields: [] }, crypto.randomUUID());
    expect(workloadFormSchema.safeParse([row]).success).toBe(false);
    const reviewed = { ...row, reviewed: true };
    const copy = duplicateWorkload(reviewed);
    expect(copy.id).not.toEqual(row.id);
    expect(workloadFormSchema.safeParse([reviewed, copy]).success).toBe(false);
    const [validated] = workloadFormSchema.parse([reviewed]);
    expect(validated).toMatchObject({ provider: "Groq", inputTokens: 1500, batchableShare: 0 });
    expect(validated).not.toHaveProperty("inferredFields");
    expect(validated).not.toHaveProperty("source");
    expect(validated).not.toHaveProperty("reviewed");
  });

  it.each([
    { provider: "OpenAI" }, { modelId: "unknown" }, { inputTokens: -1 },
    { monthlyRequests: 0.5 }, { batchableShare: 101 }, { inferredFields: ["charge"] },
    { source: "manual" }, { task: undefined }, { quality: "unlisted" },
  ])("rejects malformed or inconsistent output %j", (changes) => {
    expect(intakeResultSchema.safeParse({ workloads: [{ ...line, ...changes }] }).success).toBe(false);
  });

  it("validates the entire response before appending any rows", () => {
    expect(intakeResultSchema.safeParse({ workloads: [line, line] }).success).toBe(true);
    expect(intakeResultSchema.safeParse({ workloads: Array(5).fill(line) }).success).toBe(false);
    expect(intakeResultSchema.safeParse({ workloads: [line, { ...line, outputTokens: "500" }] }).success).toBe(false);
    expect(intakeResultSchema.safeParse({ workloads: [line], savings: 800 }).success).toBe(false);
  });
});
