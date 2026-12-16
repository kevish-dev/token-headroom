import type { ModelId } from "./catalog";
import type { Workload } from "./workloads";

export type QualityTier = 1 | 2 | 3;
export const tierNames = { 1: "Economy", 2: "General", 3: "Frontier" };

const taskColumn = { chat: 0, classification: 1, summarisation: 2, code: 3, rag: 4, agentic: 5 } as const;

// Order matches MODEL_TIERS.md. These are task-fit judgments, not measured guarantees.
const tiers: Record<ModelId, readonly [QualityTier, QualityTier, QualityTier, QualityTier, QualityTier, QualityTier]> = {
  "gpt-6.3-astra":        [3, 3, 3, 3, 3, 3],
  "gpt-6.2-sol":          [3, 3, 3, 3, 3, 3],
  "gpt-6.1-terra":        [2, 2, 2, 2, 2, 2],
  "gpt-6-luna":          [2, 2, 2, 1, 1, 1],
  "claude-fable-5-2":    [3, 3, 3, 3, 3, 3],
  "claude-opus-5-5":     [3, 3, 3, 3, 3, 3],
  "claude-sonnet-5-5":   [3, 3, 3, 3, 3, 3],
  "claude-haiku-5-5":    [2, 2, 2, 1, 2, 1],
  "gemini-4-carbon":     [3, 3, 3, 3, 3, 3],
  "gemini-4-neon":       [3, 3, 3, 3, 3, 3],
  "gemini-4-hydrogen":   [2, 2, 2, 2, 2, 2],
  "gemini-3.5-flash-lite": [2, 2, 2, 1, 1, 1],
  "mistral-large-4":     [2, 2, 2, 2, 2, 2],
  "mistral-small-4":     [2, 2, 2, 2, 1, 1],
  "ministral-3b-2512":   [1, 1, 1, 1, 1, 1],
  "deepseek-v4-pro":     [2, 2, 2, 3, 2, 3],
  "deepseek-flash":      [2, 2, 2, 3, 2, 2],
  "deepseek-v3.2-deepinfra": [2, 2, 2, 2, 2, 2],
  "groq-gpt-oss-120b":   [2, 2, 2, 2, 2, 2],
  "groq-qwen3.8-27b":    [2, 2, 2, 2, 2, 2],
  "groq-gpt-oss-20b":    [1, 2, 1, 1, 1, 1],
};

export function tierFor(id: ModelId, task: Workload["task"]): QualityTier {
  return tiers[id][taskColumn[task]];
}

export const minimumTier: Record<Workload["quality"], QualityTier> = { frontier: 3, adequate: 2, cheapest: 1 };
