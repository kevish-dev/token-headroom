import { grade } from "./registry/benchmarks";
import {
  minimumTier, registrySchema, type ModelDefinition, type Provider, type Quality, type Rates, type Task,
} from "./registry/schema";
import { openaiModels } from "./registry/openai";
import { anthropicModels } from "./registry/anthropic";
import { googleModels } from "./registry/google";
import { mistralModels } from "./registry/mistral";
import { deepseekModels } from "./registry/deepseek";
import { groqModels } from "./registry/groq";

export { providers, type Provider, type Rates, type Task, type Quality } from "./registry/schema";
export const pricingCheckedOn = "2026-12-16";

const definitions = [
  ...openaiModels, ...anthropicModels, ...googleModels,
  ...mistralModels, ...deepseekModels, ...groqModels,
] as const;
export type ModelId = (typeof definitions)[number]["id"];
export type CatalogModel = ModelDefinition & { readonly id: ModelId };
export type PricedModel = CatalogModel;

// Zod checks the whole snapshot once, including cross-provider uniqueness.
// Its string validation widens the literal IDs, which are known from the input above.
export const catalog = registrySchema.parse(definitions) as readonly CatalogModel[];
const byId = new Map<string, CatalogModel>(catalog.map((model) => [model.id, model]));

export function findModel(id: string) {
  return byId.get(id);
}

export function getModel(id: ModelId): CatalogModel {
  const model = findModel(id);
  if (!model) throw new RangeError(`Unknown model: ${id}`);
  return model;
}

export function modelsForProvider(provider: Provider) {
  return catalog.filter((model) => model.provider === provider);
}

export function findByApiId(host: Provider | "DeepInfra", apiId: string) {
  return catalog.find((model) => (model.host ?? model.provider) === host && model.apiId === apiId);
}

export function fitsModel(model: CatalogModel, inputTokens: number, outputTokens: number, longDecode = false) {
  if (![inputTokens, outputTokens].every((count) => Number.isFinite(count) && count >= 0)) return false;
  const { context, input, output, longDecode: extended } = model.limits;
  const ceiling = longDecode && extended ? extended : output;
  return (!input || inputTokens <= input) && (!ceiling || outputTokens <= ceiling)
    && (!context || inputTokens + outputTokens <= context);
}

export function tierFor(id: ModelId, task: Task) {
  return grade(getModel(id).benchmarks[task]);
}

export function meetsQuality(model: CatalogModel, task: Task, quality: Quality) {
  return tierFor(model.id, task) >= minimumTier[quality];
}

export function eligibleModels(task: Task, quality: Quality, provider?: Provider) {
  return (provider ? modelsForProvider(provider) : catalog)
    .filter((model) => !model.preview && meetsQuality(model, task, quality));
}

// Unknown request timing uses the standard (peak) schedule. Callers own the
// schedule, including local holidays. Never read the wall clock for a quote.
export function ratesFor(model: CatalogModel, inputTokens: number, period: "standard" | "offPeak" = "standard"): Rates {
  if (!Number.isFinite(inputTokens) || inputTokens < 0) throw new RangeError("Invalid input token count");
  if (period === "offPeak" && model.offPeak) return model.offPeak;
  const long = model.longContext;
  return long && inputTokens > long.above ? long.rates : model.rates;
}

export function batchRatesFor(model: CatalogModel, inputTokens: number): Rates | null {
  if (!model.batch) return null;
  const rates = ratesFor(model, inputTokens);
  const { multiplier, cache } = model.batch;
  const scale = (value: number) => value * multiplier;
  return {
    inputUsdPerMillion: scale(rates.inputUsdPerMillion),
    outputUsdPerMillion: scale(rates.outputUsdPerMillion),
    ...(cache === "combined" && rates.cacheRead !== undefined && { cacheRead: scale(rates.cacheRead) }),
    ...(cache === "combined" && rates.cacheWrite !== undefined && { cacheWrite: scale(rates.cacheWrite) }),
    ...(cache === "combined" && rates.extendedWrite !== undefined && { extendedWrite: scale(rates.extendedWrite) }),
  };
}

// Shared tokens must match from the start. A DeepSeek hit additionally needs
// an entire persisted prefix unit, which a percentage alone cannot prove.
export function cacheableTokens(model: CatalogModel, prefix: number, completeUnit = false) {
  const policy = model.cache;
  if (!policy || !Number.isFinite(prefix) || prefix <= 0) return 0;
  if (policy.mode === "prefix-units" && !completeUnit) return 0;
  const threshold = policy.minimum ?? policy.estimateMinimum ?? 1;
  if (prefix < threshold) return 0;
  const block = policy.block ?? 1;
  return Math.floor(prefix / block) * block;
}
