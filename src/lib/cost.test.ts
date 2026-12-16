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
    expect(result.lines[0].inputTokens.toString()).toBe("60000000");
    expect(result.lines[0].outputTokens.toString()).toBe("20000000");
    expect(result.lines[0].monthlyUsd.toString()).toBe("320");
    expect(result.inputUsd.toString()).toBe("120");
    expect(result.outputUsd.toString()).toBe("200");
    expect(result.monthlyUsd.toString()).toBe("320");
  });

  it("adds workloads using their respective providers’ prices", () => {
    const result = estimateBaseline([support, {
      ...support, provider: "Anthropic", modelId: "claude-sonnet-5-5", monthlyRequests: 200_000, inputTokens: 350, outputTokens: 50,
    }]);
    expect(result.lines.map((line) => line.monthlyUsd.toString())).toEqual(["320", "240"]);
    expect(result.monthlyUsd.toString()).toBe("560");
  });

  it("preserves fractional average tokens and sub-cent costs before display rounding", () => {
    const result = estimateBaseline([{ ...support, modelId: "gpt-6-luna", monthlyRequests: 10, inputTokens: 1.5, outputTokens: 0 }]);
    expect(result.lines[0].inputTokens.toString()).toBe("15");
    expect(result.monthlyUsd.toString()).toBe("0.0000015");
  });

  it("keeps the on-demand baseline independent of optional discount inputs", () => {
    expect(estimateBaseline([{ ...support, repeatedPrefix: 80, batchableShare: 100 }]).monthlyUsd.toString()).toBe("320");
  });
});
