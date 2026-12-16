import { z } from "zod";
import type { QualityTier } from "./schema";

// Cutoffs are product policy. The scores in the provider files are observations.
// Null caps an indirect signal at General, regardless of the raw score.
export const metrics = {
  liveCode: {
    name: "LiveCodeBench", general: 40, frontier: null,
    url: "https://livecodebench.github.io/",
    meaning: "Programming exercises (%). Partial evidence for real repository changes.",
  },
  email: {
    name: "Benchable email baseline", general: 90, frontier: null,
    url: "https://www.directia.fr/benchmark-benchable-email-classification-baseline/",
    meaning: "Six-category email label accuracy (%), an easier classification test.",
  },
  text: {
    name: "Text Arena", general: 1400, frontier: 1500,
    url: "https://arena.ai/leaderboard/chat/text",
    meaning: "Preference rating for conversation.",
  },
  extraction: {
    name: "Legal Benchmarks", general: 40, frontier: 60,
    url: "https://www.legalbenchmarks.ai/ai-info",
    meaning: "Strict document extraction pass rate (%). A proxy for structured classification.",
  },
  instruction: {
    name: "Arena Instruction Following", general: 1400, frontier: null,
    url: "https://arena.ai/leaderboard/chat/text/instruction-following",
    meaning: "Constraint following in user preferences, an indirect extraction signal.",
  },
  ifBench: {
    name: "IFBench", general: 50, frontier: null,
    url: "https://huggingface.co/datasets/allenai/IFBench_test",
    meaning: "Unseen instruction constraints (%), a weak proxy for dialogue or extraction.",
  },
  memory: {
    name: "Moreflow", general: 6, frontier: 7,
    url: "https://moreflow.io/en/evals/memory",
    meaning: "Summary and memory cases passed out of eight. Small suite with one run per model.",
  },
  factual: {
    name: "Vectara", general: 90, frontier: 95,
    url: "https://github.com/vectara/hallucination-leaderboard",
    meaning: "Short summaries with factual consistency (%). Omits coverage and style.",
  },
  longQuery: {
    name: "Arena Longer Queries", general: 1400, frontier: null,
    url: "https://arena.ai/leaderboard/chat/text/longer-query",
    meaning: "Preference on longer inputs, a weak proxy for condensation.",
  },
  coding: {
    name: "FrontierCode 2.0", general: 15, frontier: 42,
    url: "https://artificialanalysis.ai/evaluations/frontiercode-2-0",
    meaning: "Repository changes that meet merge criteria (%).",
  },
  codeArena: {
    name: "Arena Coding", general: 1400, frontier: null,
    url: "https://arena.ai/leaderboard/chat/text/coding",
    meaning: "Human coding preferences when a matching FrontierCode run was unavailable.",
  },
  routing: {
    name: "AIMultiple", general: 70, frontier: 90,
    url: "https://aimultiple.com/agentic-rag",
    meaning: "SQL database selection on 184 hard cases (%). Tests source choice, only one part of RAG.",
  },
  lcr: {
    name: "AA-LCR", general: 60, frontier: null,
    url: "https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning",
    meaning: "Reasoning over long documents (%), used as a proxy for answering from context.",
  },
  automation: {
    name: "AutomationBench", general: 35, frontier: 70,
    url: "https://artificialanalysis.ai/evaluations/automationbench-aa/",
    meaning: "SaaS workflow objectives achieved (%).",
  },
  terminal: {
    name: "Terminal-Bench 2.0", general: 30, frontier: null,
    url: "https://www.tbench.ai/leaderboard/terminal-bench/2.0",
    meaning: "Terminal task success (%) for an older model with no comparable workflow result.",
  },
  index: {
    name: "AA Intelligence Index", general: 25, frontier: null,
    url: "https://artificialanalysis.ai/leaderboards/models",
    meaning: "Broad capability at max effort. Weak evidence for conversation on the December Flash build.",
  },
  contact: {
    name: "Contact center classification", general: 70, frontier: 85,
    url: "https://arxiv.org/pdf/2611.22949#page=4",
    meaning: "Mean exact match across six zero-shot classification tasks (%), Table 2.",
  },
} as const;

type Metric = keyof typeof metrics;
function observation<const T extends [Metric, ...Metric[]]>(...choices: T) {
  return z.tuple([z.enum(choices), z.number().nonnegative()]).refine(([metric, score]) => {
    if (metric === "memory") return Number.isInteger(score) && score <= 8;
    if (["text", "instruction", "longQuery", "codeArena"].includes(metric)) return score > 0;
    return score <= 100;
  }, "Score outside the benchmark scale").readonly();
}

export const benchmarkSchema = z.strictObject({
  chat: observation("text", "ifBench", "index"),
  classification: observation("extraction", "contact", "instruction", "ifBench", "routing", "email"),
  summarisation: observation("memory", "factual", "longQuery"),
  code: observation("coding", "codeArena", "liveCode"),
  rag: observation("routing", "lcr"),
  agentic: observation("automation", "terminal"),
}).readonly();

export function grade([metric, score]: readonly [Metric, number]): QualityTier {
  const { general, frontier } = metrics[metric];
  if (frontier !== null && score >= frontier) return 3;
  return score >= general ? 2 : 1;
}
