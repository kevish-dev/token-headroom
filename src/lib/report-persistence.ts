import { createHash } from "node:crypto";
import { z } from "zod";
import { catalog, pricingCheckedOn } from "./catalog";
import { getDb } from "./db";
import type { optimizeWorkloads } from "./optimizer";
import { metrics } from "./registry/benchmarks";
import { minimumTier, modelDefinition } from "./registry/schema";
import { reportAssumptionsSchema, reportIdentitySchema, reportIdSchema, reportSchema } from "./report-snapshot";

// Distinguish registry contents from the version of the persisted JSON format.
export const registryVersion = "sha256:" + createHash("sha256")
  .update(JSON.stringify({ catalog, metrics, minimumTier, pricingCheckedOn }))
  .digest("hex");

const monetary = reportSchema.shape.monthlyUsd;
const previewLine = reportSchema.shape.lines.element;
const previewPlan = previewLine.shape.chosen;
const allocationV1 = previewPlan.shape.allocations.element.extend({
  model: modelDefinition,
  reusablePrefixTokens: z.int().nonnegative(),
  listUsd: monetary, batch: monetary, cache: monetary,
});
const planV1 = previewPlan.extend({
  model: modelDefinition,
  allocations: z.array(allocationV1).min(1).max(2),
  listUsd: monetary, batch: monetary, cache: monetary,
});
const strategySavings = reportSchema.shape.savings.extend({ committed: monetary });

// V1 preserves the engine's full response and allowlists its fields. Keep a separate
// reader when introducing a new stored format so older report links still resolve.
export const storedResultV1 = reportSchema.extend({
  inputUsd: monetary, outputUsd: monetary, strategySavings,
  lines: z.array(previewLine.extend({
    model: modelDefinition,
    inputTokens: monetary, outputTokens: monetary, optimizedUsd: monetary,
    annualSavings: monetary, savingsPercent: monetary, committedSavings: monetary, strategySavings,
    chosen: planV1,
    route: planV1.optional(),
    options: z.array(planV1.extend({ tier: previewLine.shape.currentTier })).max(3),
  })).min(1).max(20),
  reportAssumptions: reportAssumptionsSchema,
});
const snapshotV1 = z.object({ version: z.literal(1), result: storedResultV1 });
const identityFields = { id: true, registryVersion: true, createdAt: true } as const;

export async function saveReport(result: ReturnType<typeof optimizeWorkloads>) {
  // Decimal.js serializes without loss. Only validated numeric workloads and
  // registry-owned model information pass the snapshot schema.
  const snapshot = snapshotV1.parse({ version: 1, result: JSON.parse(JSON.stringify(result)) });
  // Prisma accepts JSON values, including the readonly arrays validated by Zod.
  // The JSON round trip also drops undefined optional properties.
  const row = await getDb().report.create({
    data: { snapshot: JSON.parse(JSON.stringify(snapshot)), registryVersion },
    select: identityFields,
  });
  return { reportIdentity: reportIdentitySchema.parse({ ...row, createdAt: row.createdAt.toISOString() }), ...snapshot.result };
}

export async function loadReport(value: string) {
  const id = reportIdSchema.safeParse(value);
  if (!id.success) return { kind: "invalid" } as const;
  const row = await getDb().report.findUnique({
    where: { id: id.data },
    select: { ...identityFields, snapshot: true },
  });
  if (!row || row.registryVersion === "legacy") return { kind: "missing" } as const;
  const reportIdentity = reportIdentitySchema.parse({
    id: row.id, registryVersion: row.registryVersion, createdAt: row.createdAt.toISOString(),
  });
  const { result } = snapshotV1.parse(row.snapshot);
  return { kind: "found", report: { reportIdentity, ...result } } as const;
}
