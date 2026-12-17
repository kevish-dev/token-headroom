import { z } from "zod";
import { maxWorkloads, providerSchema, qualitySchema, taskSchema } from "./workloads";

const amount = z.string().max(100).regex(/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i).refine((value) => Number.isFinite(Number(value)));
const model = z.object({ id: z.string().min(1).max(100), name: z.string().min(1).max(120) });
const tier = z.union([z.literal(1), z.literal(2), z.literal(3)]);
// Stored workloads are validated when created. Read them without consulting current model IDs or limits.
export const quotedWorkloadSchema = z.object({
  id: z.uuid(), provider: providerSchema, modelId: z.string().min(1).max(100),
  task: taskSchema, quality: qualitySchema, monthlyRequests: z.int().positive(),
  inputTokens: z.number().nonnegative(), outputTokens: z.number().nonnegative(),
  repeatedPrefix: z.number().min(0).max(100), batchableShare: z.number().min(0).max(100),
});
const savings = z.object({ downgrade: amount, routing: amount, batch: amount, cache: amount });
const totals = z.object({ optimizedUsd: amount, monthlySavings: amount, annualSavings: amount, savingsPercent: amount });
const share = z.number().min(0).max(1);
export const reportAssumptionsSchema = z.object({ routingShare: share, cacheHitShare: share, committedDiscount: share });
const allocation = z.object({ model, requests: amount, batchedRequests: amount, monthlyUsd: amount });
const plan = z.object({
  kind: z.enum(["keep", "switch", "route", "unresolved"]), model, monthlyUsd: amount,
  allocations: z.array(allocation).min(1).max(2),
});

export const reportSchema = totals.extend({
  pricingCheckedOn: z.iso.date(),
  reportAssumptions: reportAssumptionsSchema.optional(),
  monthlyUsd: amount,
  committedSavings: amount,
  withCommittedCapacity: totals,
  savings,
  lines: z.array(z.object({
    workload: quotedWorkloadSchema,
    model, currentTier: tier, chosen: plan, route: plan.optional(), savings,
    monthlyUsd: amount, inputUsd: amount, outputUsd: amount, monthlySavings: amount,
    options: z.array(z.object({ model, tier, monthlyUsd: amount })).max(3),
  })).min(1).max(maxWorkloads),
});

export const reportIdSchema = z.uuidv4();
export const reportIdentitySchema = z.object({
  id: reportIdSchema,
  registryVersion: z.string().regex(/^sha256:[a-f0-9]{64}$/),
  createdAt: z.iso.datetime(),
});
export const dashboardReportSchema = reportSchema.extend({ reportIdentity: reportIdentitySchema.optional() });
export type DashboardReport = z.infer<typeof dashboardReportSchema>;
export type ReportIdentity = z.infer<typeof reportIdentitySchema>;
export const savedReportKey = "tokenheadroom.report.v1";
const maxJsonBytes = 128 * 1024;
const maxFragmentLength = 24_000;

export function reportIntent(monthlySavings: string) {
  const savings = Number(monthlySavings);
  return savings > 1000 ? "consultation" : savings >= 50 ? "email" : "price-alert";
}

export async function encodeReport(report: DashboardReport) {
  const stream = new Blob([JSON.stringify(reportSchema.parse(report))]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const encoded = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  if (encoded.length > maxFragmentLength) throw new Error("This report is too large to share as a link.");
  return encoded;
}

export async function decodeReport(fragment: string) {
  if (fragment.length > maxFragmentLength || !/^[\w-]+$/.test(fragment)) throw new Error("Invalid report link.");
  const binary = atob(fragment.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (value) => value.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let json = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxJsonBytes) throw new Error("Report exceeds the snapshot limit.");
      json += decoder.decode(chunk.value, { stream: true });
    }
    return reportSchema.parse(JSON.parse(json + decoder.decode()));
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
