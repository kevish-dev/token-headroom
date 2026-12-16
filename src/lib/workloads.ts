import { z } from "zod";
import { findModel, fitsModel, type ModelId } from "./catalog";

export const tasks = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const qualityRequirements = {
  frontier: "Must stay frontier",
  adequate: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const maxWorkloads = 20;
export const workloadFields = [
  "modelId", "monthlyRequests", "inputTokens", "outputTokens",
  "task", "quality", "repeatedPrefix", "batchableShare",
] as const;
export type WorkloadField = (typeof workloadFields)[number];

export const taskSchema = z.enum(Object.keys(tasks) as (keyof typeof tasks)[]);
export const qualitySchema = z.enum(Object.keys(qualityRequirements) as (keyof typeof qualityRequirements)[]);

function numberField(label: string, rule: z.ZodNumber) {
  return z.string().trim().min(1, `Enter ${label}.`)
    .regex(/^\d+(?:\.\d+)?$/, `Enter a number for ${label}.`)
    .transform(Number)
    .pipe(rule);
}

export const tokenAverage = z.number().min(0).max(1_000_000, "Enter up to 1,000,000 tokens.");
export const workloadPercent = z.number().min(0).max(100, "Enter a percentage from 0 to 100.");

export const monthlyRequestCount = z.number().int("Enter a whole request count.")
  .min(1, "Enter at least 1 request.").max(1_000_000_000, "Enter up to 1 billion requests.");

const workloadDraftSchema = z.object({
  id: z.uuid(),
  modelId: z.string(),
  monthlyRequests: z.string(),
  inputTokens: z.string(),
  outputTokens: z.string(),
  task: taskSchema,
  quality: qualitySchema,
  repeatedPrefix: z.string(),
  batchableShare: z.string(),
  inferredFields: z.array(z.enum(workloadFields)).max(workloadFields.length).optional(),
});

export const workloadDraftsSchema = z.array(workloadDraftSchema).min(1).max(maxWorkloads)
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length);

export const workloadFormSchema = z.array(workloadDraftSchema.extend({
  modelId: z.custom<ModelId>((value) => typeof value === "string" && Boolean(findModel(value)), "Choose a current model."),
  monthlyRequests: numberField("monthly requests", monthlyRequestCount),
  inputTokens: numberField("average input tokens", tokenAverage),
  outputTokens: numberField("average output tokens", tokenAverage),
  repeatedPrefix: numberField("repeated input", workloadPercent),
  batchableShare: numberField("requests that can wait", workloadPercent),
}).refine((row) => row.inputTokens + row.outputTokens > 0, {
  path: ["inputTokens"],
  message: "Enter at least one nonzero token average.",
}).refine((row) => {
  const model = findModel(row.modelId);
  return !model || fitsModel(model, row.inputTokens, row.outputTokens);
}, {
  path: ["inputTokens"],
  message: "Input and output token averages must fit the selected model’s limits.",
})).min(1).max(maxWorkloads);

export type WorkloadDraft = z.infer<typeof workloadDraftSchema>;
export type Workload = z.infer<typeof workloadFormSchema>[number];

export function emptyWorkload(id: string): WorkloadDraft {
  return {
    id,
    modelId: "",
    monthlyRequests: "",
    inputTokens: "",
    outputTokens: "",
    task: "chat",
    quality: "adequate",
    repeatedPrefix: "0",
    batchableShare: "0",
  };
}
