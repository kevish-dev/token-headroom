import { describe, expect, it } from "vitest";
import { estimateBaseline } from "./cost";
import type { Workload } from "./workloads";

const support: Workload = {
  id: "00000000-0000-4000-8000-000000000001",
  provider: "OpenAI",
  modelId: "gpt-6.2-sol",
  monthlyRequests: 40_000,
  inputTokens: 1_500,
  outputTokens: 500,
  task: "chat",
  quality: "adequate",
  repeatedPrefix: 0,
  batchableShare: 0,
};

describe("estimateBaseline", () => {
  it("converts average tokens per request to monthly input and output costs", () => {
    const result = estimateBaseline([support]);
    expect(result.lines[0]).toMatchObject({ inputTokens: 60_000_000, outputTokens: 20_000_000, monthlyUsd: 320 });
    expect(result).toMatchObject({ inputUsd: 120, outputUsd: 200, monthlyUsd: 320 });
  });

  it("adds workloads using their respective providers’ prices", () => {
    const result = estimateBaseline([support, {
      ...support, provider: "Anthropic", modelId: "claude-sonnet-5-5", monthlyRequests: 200_000, inputTokens: 350, outputTokens: 50,
    }]);
    expect(result.lines.map((line) => line.monthlyUsd)).toEqual([320, 240]);
    expect(result.monthlyUsd).toBe(560);
  });

  it("preserves fractional average tokens and sub-cent costs before display rounding", () => {
    const result = estimateBaseline([{ ...support, modelId: "gpt-6-luna", monthlyRequests: 10, inputTokens: 1.5, outputTokens: 0 }]);
    expect(result.lines[0].inputTokens).toBe(15);
    expect(result.monthlyUsd).toBeCloseTo(0.0000015, 12);
  });

  it("keeps the on-demand baseline independent of optional discount inputs", () => {
    expect(estimateBaseline([{ ...support, repeatedPrefix: 80, batchableShare: 100 }]).monthlyUsd).toBe(320);
  });
});
