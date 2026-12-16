import { z } from "zod";
import { catalog, findModel, fitsModel, providers } from "./catalog";
import { tasks, qualityRequirements } from "./registry/schema";

export { tasks, qualityRequirements };

export const maxWorkloads = 20;
export const workloadFields = [
  "provider", "modelId", "monthlyRequests", "inputTokens", "outputTokens",
  "task", "quality", "repeatedPrefix", "batchableShare",
] as const;
export type WorkloadField = (typeof workloadFields)[number];

export const providerSchema = z.enum(providers, { error: "Choose a provider." });
export const modelSchema = z.enum(catalog.map((model) => model.id), { error: "Choose a current model." });
export const taskSchema = z.enum(Object.keys(tasks) as (keyof typeof tasks)[], { error: "Choose a task type." });
export const qualitySchema = z.enum(Object.keys(qualityRequirements) as (keyof typeof qualityRequirements)[], {
  error: "Choose a quality requirement.",
});

function numberField(label: string, rule: z.ZodNumber) {
  return z.string().trim().min(1, `Enter ${label}.`)
    .regex(/^\d+(?:\.\d+)?$/, `Enter a number for ${label}.`)
    .transform(Number)
    .pipe(rule);
}

const maxTokens = Math.max(...catalog.map(({ limits }) => limits.input ?? limits.context ?? 0));
export const tokenAverage = z.number().min(0).max(maxTokens, "Token count exceeds the registered model limits.");
export const workloadPercent = z.number().min(0).max(100, "Enter a percentage from 0 to 100.");
export const monthlyRequestCount = z.number().int("Enter a whole request count.")
  .min(1, "Enter at least 1 request.").max(1_000_000_000, "Enter up to 1 billion requests.");

// Drafts can be incomplete. Only the submission schema converts text to numbers.
export const workloadDraftSchema = z.object({
  id: z.uuid(),
  provider: providerSchema.or(z.literal("")),
  modelId: z.string(),
  monthlyRequests: z.string(),
  inputTokens: z.string(),
  outputTokens: z.string(),
  task: taskSchema.or(z.literal("")),
  quality: qualitySchema.or(z.literal("")),
  repeatedPrefix: z.string(),
  batchableShare: z.string(),
  source: z.enum(["manual", "ai"]),
  inferredFields: z.array(z.enum(workloadFields)).max(workloadFields.length),
  reviewed: z.boolean(),
});
export type WorkloadDraft = z.infer<typeof workloadDraftSchema>;

function distinctIds(rows: { id: string }[]) {
  return new Set(rows.map((row) => row.id)).size === rows.length;
}

export const workloadDraftsSchema = z.array(workloadDraftSchema).min(1).max(maxWorkloads).refine(distinctIds);

export const workloadSchema = z.strictObject({
  id: workloadDraftSchema.shape.id,
  provider: providerSchema,
  modelId: modelSchema,
  monthlyRequests: monthlyRequestCount,
  inputTokens: tokenAverage,
  outputTokens: tokenAverage,
  task: taskSchema,
  quality: qualitySchema,
  repeatedPrefix: workloadPercent,
  batchableShare: workloadPercent,
}).refine((row) => findModel(row.modelId)?.provider === row.provider, {
  path: ["modelId"],
  message: "Choose a model from the selected provider.",
}).refine((row) => row.inputTokens + row.outputTokens > 0, {
  path: ["inputTokens"],
  message: "Enter at least one nonzero token average.",
}).refine((row) => {
  const model = findModel(row.modelId);
  return !model || fitsModel(model, row.inputTokens, row.outputTokens);
}, {
  path: ["inputTokens"],
  message: "Input and output token averages must fit the selected model’s limits.",
});

export const workloadsSchema = z.array(workloadSchema).min(1).max(maxWorkloads).refine(distinctIds, "Duplicate workload IDs.");

const validatedRow = workloadDraftSchema.extend({
  provider: workloadDraftSchema.shape.provider.pipe(providerSchema),
  modelId: z.string().pipe(modelSchema),
  task: workloadDraftSchema.shape.task.pipe(taskSchema),
  quality: workloadDraftSchema.shape.quality.pipe(qualitySchema),
  monthlyRequests: numberField("monthly requests", monthlyRequestCount),
  inputTokens: numberField("average input tokens", tokenAverage),
  outputTokens: numberField("average output tokens", tokenAverage),
  repeatedPrefix: numberField("repeated input", workloadPercent),
  batchableShare: numberField("requests that can wait", workloadPercent),
}).refine((row) => row.source === "manual" || row.reviewed, {
  path: ["reviewed"],
  message: "Review this AI workload before calculating.",
}).transform((row) => ({
  id: row.id, provider: row.provider, modelId: row.modelId, task: row.task, quality: row.quality,
  monthlyRequests: row.monthlyRequests, inputTokens: row.inputTokens, outputTokens: row.outputTokens,
  repeatedPrefix: row.repeatedPrefix, batchableShare: row.batchableShare,
})).pipe(workloadSchema);

export const workloadFormSchema = z.array(validatedRow).min(1).max(maxWorkloads).refine(distinctIds);
export const worksheetSchema = z.object({ workloads: workloadFormSchema });
export type Workload = z.output<typeof workloadSchema>;

export function emptyWorkload(id: string): WorkloadDraft {
  return {
    id,
    provider: "",
    modelId: "",
    monthlyRequests: "",
    inputTokens: "",
    outputTokens: "",
    task: "chat",
    quality: "adequate",
    repeatedPrefix: "0",
    batchableShare: "0",
    source: "manual",
    inferredFields: [],
    reviewed: false,
  };
}

export function isEmptyWorkload(row: WorkloadDraft) {
  const defaults = emptyWorkload(row.id);
  return row.source === "manual" && workloadFields.every((key) => row[key] === defaults[key]);
}

export function duplicateWorkload(row: WorkloadDraft): WorkloadDraft {
  return { ...row, id: crypto.randomUUID(), inferredFields: [...row.inferredFields], reviewed: false };
}
