import { describe, expect, it } from "vitest";
import {
  batchRatesFor, cacheableTokens, catalog, eligibleModels, findByApiId, findModel,
  fitsModel, getModel, meetsQuality, modelsForProvider, providers, ratesFor, tierFor,
} from "./catalog";
import { grade } from "./registry/benchmarks";
import { modelDefinition, registrySchema, tasks, type Task } from "./registry/schema";
import { groqRequestBody, intakePrompt } from "./intake-prompt";
import { intakeResultSchema } from "./intake";

const sol = getModel("gpt-6.2-sol");
const haiku = getModel("claude-haiku-5-5");
const groq = getModel("groq-gpt-oss-20b");

describe("registry integrity", () => {
  it("covers every required group, enforces ID uniqueness and resolves all references", () => {
    expect(providers).toEqual(["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq"]);
    expect(registrySchema.safeParse(catalog).success).toBe(true);
    for (const provider of providers) {
      const models = modelsForProvider(provider);
      expect(new Set(models.map((model) => model.name)).size).toBeGreaterThanOrEqual(3);
      for (const model of models) {
        expect(model.provider).toBe(provider);
        expect(findModel(model.id)).toBe(model);
        expect(findByApiId(model.host ?? provider, model.apiId)).toBe(model);
        for (const task of Object.keys(tasks) as Task[]) {
          expect([1, 2, 3]).toContain(tierFor(model.id, task));
        }
      }
    }
    expect(findModel("not-a-model")).toBeUndefined();
    expect(findByApiId("OpenAI", groq.apiId)).toBeUndefined();
  });

  it("keeps stable draft IDs separate from host API IDs", () => {
    expect(findByApiId("Groq", "openai/gpt-oss-20b")).toBe(groq);
    expect(findByApiId("Mistral", "mistral-small-2603")?.id).toBe("mistral-small-4");
    const hosted = getModel("deepseek-v3.2-deepinfra");
    expect(findByApiId("DeepSeek", hosted.apiId)).toBeUndefined();
    expect(findByApiId("DeepInfra", hosted.apiId)).toBe(hosted);
    expect(hosted.name).toContain("DeepInfra");
    expect(hosted.limits.output).toBeNull();
    expect(fitsModel(hosted, 16_384, 147_456)).toBe(true);
    expect(fitsModel(hosted, 16_385, 147_456)).toBe(false);
  });

  it("rejects duplicate identities and missing provider coverage", () => {
    expect(registrySchema.safeParse([...catalog, { ...sol, apiId: "different" }]).success).toBe(false);
    expect(registrySchema.safeParse([...catalog, { ...sol, id: "different" }]).success).toBe(false);
    expect(registrySchema.safeParse(catalog.filter((m) => m.provider !== "Google")).success).toBe(false);
  });

  it.each([
    { rates: { ...sol.rates, inputUsdPerMillion: -1 } },
    { rates: { ...sol.rates, outputUsdPerMillion: Infinity } },
    { limits: { context: 1000, output: 1001 } },
    { cache: null },
    { cache: { ...sol.cache, block: 0 } },
    { batch: { ...sol.batch, multiplier: 0 } },
    { longContext: { above: 2_000_000, rates: sol.rates } },
    { benchmarks: { ...sol.benchmarks, chat: ["coding", 80] } },
    { benchmarks: { ...sol.benchmarks, code: ["coding", 105] } },
    { benchmarks: { ...sol.benchmarks, agentic: undefined } },
    { pricingUrl: "not-a-source" },
    { evidence: [] },
  ])("rejects malformed or contradictory metadata %j", (patch) => {
    expect(modelDefinition.safeParse({ ...sol, ...patch }).success).toBe(false);
  });

  it("supplies the real Groq API model and accepts every stable ID in the extraction contract", () => {
    expect(JSON.parse(groqRequestBody("test")).model).toBe(groq.apiId);
    for (const m of catalog) {
      expect(intakePrompt).toContain([m.id, m.provider, m.name, m.host ?? m.provider, m.apiId].join(" | "));
      expect(intakeResultSchema.safeParse({ workloads: [{
        provider: m.provider, modelId: m.id, monthlyRequests: null, inputTokens: null, outputTokens: null,
        task: null, quality: null, repeatedPrefix: null, batchableShare: null, inferredFields: [],
      }] }).success).toBe(true);
    }
  });
});

describe("provider policy", () => {
  it("distinguishes combined windows, input ceilings, output caps and long-decode opt-in", () => {
    const carbon = getModel("gemini-4-carbon");
    expect(fitsModel(carbon, 500, 65_537)).toBe(false);
    expect(fitsModel(carbon, 500, 65_537, true)).toBe(true);
    expect(fitsModel(carbon, 1_000_000, 50_000, true)).toBe(false);
    expect(fitsModel(getModel("gemini-3.5-flash-lite"), 1_048_576, 65_536)).toBe(true);
    expect(fitsModel(sol, 922_000, 128_000)).toBe(true);
    expect(fitsModel(sol, 922_001, 1)).toBe(false);
    expect(fitsModel(groq, 100_000, 31_073)).toBe(false);
    expect(fitsModel(groq, -1, 1)).toBe(false);
  });

  it("changes rates above the threshold, including writes and batch rates", () => {
    expect(ratesFor(sol, 272_000)).toEqual(sol.rates);
    expect(ratesFor(sol, 272_001)).toEqual({
      inputUsdPerMillion: 4, outputUsdPerMillion: 15, cacheRead: 0.2, cacheWrite: 5, extendedWrite: 10,
    });
    expect(ratesFor(haiku, 100_000).cacheWrite).toBe(0.125);
    expect(ratesFor(haiku, 100_001).extendedWrite).toBe(1);
    expect(batchRatesFor(haiku, 100_001)).toMatchObject({ cacheRead: 0.025, cacheWrite: 0.3125 });
    expect(() => ratesFor(sol, NaN)).toThrow(RangeError);
  });

  it("requires a deliberate off-peak selection and respects DeepSeek prefix units", () => {
    const flash = getModel("deepseek-flash");
    expect(ratesFor(flash, 10).inputUsdPerMillion).toBe(0.3);
    expect(ratesFor(flash, 10, "offPeak").inputUsdPerMillion).toBe(0.15);
    expect(batchRatesFor(flash, 10)).toBeNull();
    expect(cacheableTokens(flash, 400)).toBe(0);
    expect(cacheableTokens(flash, 400, true)).toBe(400);
    expect(batchRatesFor(getModel("deepseek-v3.2-deepinfra"), 10)?.inputUsdPerMillion).toBeCloseTo(0.208);
  });

  it("applies documented cache thresholds, complete blocks and no unsupported discounts", () => {
    expect(cacheableTokens(sol, 1023)).toBe(0);
    expect(cacheableTokens(sol, 1024)).toBe(1024);
    expect(cacheableTokens(haiku, 512)).toBe(512);
    expect(cacheableTokens(getModel("gemini-4-carbon"), 4095)).toBe(0);
    expect(cacheableTokens(getModel("mistral-large-4"), 127)).toBe(64);
    expect(cacheableTokens(getModel("mistral-small-4"), 5000)).toBe(0);
    expect(batchRatesFor(groq, 2000)).not.toHaveProperty("cacheRead");
    expect(batchRatesFor(getModel("groq-qwen3.8-27b"), 2000)).toBeNull();
  });

  it("grades the requested task by evidence, with inclusive cutoffs and capped proxies", () => {
    expect(grade(["coding", 42])).toBe(3);
    expect(grade(["coding", 41.9])).toBe(2);
    expect(grade(["longQuery", 1600])).toBe(2);
    expect(meetsQuality(sol, "code", "frontier")).toBe(true);
    expect(meetsQuality(sol, "classification", "frontier")).toBe(false);
    expect(eligibleModels("classification", "adequate", "Groq")).toContain(groq);
    expect(eligibleModels("code", "cheapest").every((model) => !model.preview)).toBe(true);
    expect(eligibleModels("rag", "frontier").length).toBeGreaterThan(0);
  });
});
