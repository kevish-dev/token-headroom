import { z } from "zod";
import { findModel } from "./catalog";
import {
  modelSchema, monthlyRequestCount, providerSchema, qualitySchema, taskSchema,
  tokenAverage, workloadFields, workloadPercent, type WorkloadDraft,
} from "./workloads";

export const intakeInputLimit = 1_800;
export const intakeLineLimit = 4;

// Only the wire shape is sent to Groq. Zod also checks ranges and relationships locally.
export const extractionLine = z.strictObject({
  provider: providerSchema.nullable(),
  modelId: modelSchema.nullable(),
  monthlyRequests: z.number().nullable(),
  inputTokens: z.number().nullable(),
  outputTokens: z.number().nullable(),
  task: taskSchema.nullable(),
  quality: qualitySchema.nullable(),
  repeatedPrefix: z.number().nullable(),
  batchableShare: z.number().nullable(),
  inferredFields: z.array(z.enum(workloadFields)),
});

const validatedLine = extractionLine.extend({
  monthlyRequests: monthlyRequestCount.nullable(),
  inputTokens: tokenAverage.nullable(),
  outputTokens: tokenAverage.nullable(),
  repeatedPrefix: workloadPercent.nullable(),
  batchableShare: workloadPercent.nullable(),
  inferredFields: extractionLine.shape.inferredFields.max(workloadFields.length),
}).refine((row) => !row.modelId || !row.provider || findModel(row.modelId)?.provider === row.provider)
  .refine((row) => [row.provider, row.modelId, row.monthlyRequests, row.inputTokens, row.outputTokens, row.task]
    .some((value) => value !== null));

export const intakeResultSchema = z.strictObject({
  workloads: z.array(validatedLine).min(1).max(intakeLineLimit),
});
export type IntakeResult = z.infer<typeof intakeResultSchema>;

export function extractionToDraft(line: IntakeResult["workloads"][number], id: string): WorkloadDraft {
  const inferred = new Set(line.inferredFields.filter((field) => line[field] !== null));
  const provider = line.provider ?? (line.modelId ? findModel(line.modelId)?.provider : undefined);
  if (provider && !line.provider) inferred.add("provider");

  return {
    id,
    provider: provider ?? "",
    modelId: line.modelId ?? "",
    monthlyRequests: line.monthlyRequests?.toString() ?? "",
    inputTokens: line.inputTokens?.toString() ?? "",
    outputTokens: line.outputTokens?.toString() ?? "",
    task: line.task ?? "",
    quality: line.quality ?? "",
    repeatedPrefix: line.repeatedPrefix?.toString() ?? "",
    batchableShare: line.batchableShare?.toString() ?? "",
    inferredFields: Array.from(inferred),
    source: "ai",
    reviewed: false,
  };
}
