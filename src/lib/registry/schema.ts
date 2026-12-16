import { z } from "zod";
import { benchmarkSchema } from "./benchmarks";

export const providers = ["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq"] as const;
export type Provider = (typeof providers)[number];

export const tasks = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
} as const;
export type Task = keyof typeof tasks;

export const qualityRequirements = {
  frontier: "Must stay frontier",
  adequate: "Good enough is fine",
  cheapest: "Cheapest that works",
} as const;
export type Quality = keyof typeof qualityRequirements;

export const tierNames = { 1: "Economy", 2: "General", 3: "Frontier" } as const;
export const minimumTier = { frontier: 3, adequate: 2, cheapest: 1 } as const satisfies Record<Quality, QualityTier>;

export type QualityTier = 1 | 2 | 3;
const identifier = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/);
const tokens = z.int().positive();
const source = z.url({ protocol: /^https$/ });
const price = z.number().nonnegative();

const rates = z.strictObject({
  inputUsdPerMillion: price,
  outputUsdPerMillion: price,
  cacheRead: price.optional(),
  cacheWrite: price.optional(),
  extendedWrite: price.optional(),
}).readonly();
export type Rates = z.infer<typeof rates>;

const limits = z.strictObject({
  // Null means the API publishes separate input/output limits instead.
  context: tokens.nullable(),
  input: tokens.optional(),
  output: tokens.nullable(),
  longDecode: tokens.optional(),
}).readonly();

const cache = z.strictObject({
  mode: z.enum(["automatic", "explicit", "prefix-units", "keyed"]),
  minimum: tokens.nullable(),
  estimateMinimum: tokens.optional(),
  block: tokens.optional(),
  retention: z.string().min(1),
  extendedRetention: z.string().min(1).optional(),
  source,
}).readonly();

const batch = z.strictObject({
  multiplier: z.number().positive().lt(1),
  cache: z.enum(["combined", "exclusive", "unverified"]),
  source,
}).readonly();

export const modelDefinition = z.strictObject({
  id: identifier, // Stable internal draft key, never sent as a provider API ID.
  apiId: identifier,
  provider: z.enum(providers),
  host: z.literal("DeepInfra").optional(),
  name: z.string().trim().min(1),
  preview: z.boolean().optional(),
  pricingUrl: source,
  modelUrl: source,
  limits,
  rates,
  longContext: z.strictObject({ above: tokens, rates }).readonly().optional(),
  offPeak: rates.optional(),
  cache: cache.nullable(),
  batch: batch.nullable(),
  notes: z.string().min(1),
  benchmarks: benchmarkSchema,
  rationale: z.string().min(20),
  evidence: z.array(source).min(1).readonly(),
}).superRefine((model, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message: model.id + ": " + message });
  const { context, input, output, longDecode } = model.limits;
  if (context === null && (!input || !output)) fail("Missing separate token limits");
  if (context && ((input ?? 0) > context || (output ?? 0) > context)) fail("Limits exceed context");
  if (longDecode && (!context || !output || longDecode <= output || longDecode > context)) fail("Invalid long decode limit");
  const inputCeiling = input ?? context ?? 0;
  if (model.longContext && model.longContext.above >= inputCeiling) fail("Unreachable pricing boundary");
  if (model.longContext && model.offPeak) fail("Combined price schedules require explicit rates");
  if (model.cache?.minimum && model.cache.minimum > inputCeiling) fail("Unreachable cache minimum");
  if (model.cache?.estimateMinimum && (model.cache.minimum !== null || model.cache.estimateMinimum > inputCeiling)) {
    fail("An estimated cutoff requires an unknown provider minimum and must fit the input limit");
  }
  if (model.host && !model.name.includes(model.host)) fail("Disclose the external host in the model name");
  if (model.batch?.cache === "combined" && !model.cache) fail("Combined pricing needs a cache");
  for (const band of [model.rates, model.longContext?.rates, model.offPeak]) {
    if (!band) continue;
    if (Boolean(model.cache) !== (band.cacheRead !== undefined)) fail("Cache capability and rates disagree");
    if (!model.cache && band.cacheWrite !== undefined) fail("Write rate without caching");
    if (Boolean(model.cache?.extendedRetention) !== (band.extendedWrite !== undefined)) fail("Extended write rate and TTL disagree");
    if (band.cacheRead !== undefined && band.cacheRead > band.inputUsdPerMillion) fail("Cache read exceeds standard input");
  }
}).readonly();

export type ModelDefinition = z.output<typeof modelDefinition>;

export const registrySchema = z.array(modelDefinition).superRefine((models, ctx) => {
  const ids = new Set<string>();
  const apiIds = new Set<string>();
  const names = new Set<string>();
  for (const [index, model] of models.entries()) {
    const key = (model.host ?? model.provider) + "/" + model.apiId;
    const name = model.provider + "/" + model.name.toLowerCase();
    if (ids.has(model.id) || apiIds.has(key) || names.has(name)) {
      ctx.addIssue({ code: "custom", path: [index], message: "Duplicate model name, registry key or hosted API ID" });
    }
    ids.add(model.id);
    apiIds.add(key);
    names.add(name);
  }
  for (const provider of providers) {
    if (models.filter((model) => model.provider === provider).length < 3) {
      ctx.addIssue({ code: "custom", message: "Insufficient model coverage for " + provider });
    }
  }
}).readonly();
