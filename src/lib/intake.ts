import { z } from "zod";
import { catalog } from "./catalog";
import {
  monthlyRequestCount, qualitySchema, taskSchema, tokenAverage,
  workloadFields, workloadPercent, type WorkloadDraft,
} from "./workloads";

export const intakeInputLimit = 1_800;
export const intakeLineLimit = 4;

export const intakeResultSchema = z.strictObject({
  workloads: z.array(z.strictObject({
    modelId: z.enum(catalog.map((model) => model.id)).nullable(),
    monthlyRequests: monthlyRequestCount.nullable(),
    inputTokens: tokenAverage.nullable(),
    outputTokens: tokenAverage.nullable(),
    task: taskSchema.nullable(),
    quality: qualitySchema.nullable(),
    repeatedPrefix: workloadPercent.nullable(),
    batchableShare: workloadPercent.nullable(),
    inferredFields: z.array(z.enum(workloadFields)).max(workloadFields.length),
  })).min(1).max(intakeLineLimit),
});

export type IntakeResult = z.infer<typeof intakeResultSchema>;

export function extractionToDraft(line: IntakeResult["workloads"][number], id: string): WorkloadDraft {
  const defaultable = ["task", "quality", "repeatedPrefix", "batchableShare"] as const;
  const inferred = new Set(line.inferredFields.filter((field) => line[field] !== null));
  for (const field of defaultable) {
    if (line[field] === null) inferred.add(field);
  }

  return {
    id,
    modelId: line.modelId ?? "",
    monthlyRequests: line.monthlyRequests?.toString() ?? "",
    inputTokens: line.inputTokens?.toString() ?? "",
    outputTokens: line.outputTokens?.toString() ?? "",
    task: line.task ?? "chat",
    quality: line.quality ?? "adequate",
    repeatedPrefix: line.repeatedPrefix?.toString() ?? "0",
    batchableShare: line.batchableShare?.toString() ?? "0",
    inferredFields: Array.from(inferred),
  };
}
