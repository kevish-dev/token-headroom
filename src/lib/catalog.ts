export const pricingCheckedOn = "2026-12-16";

const sources = {
  OpenAI: "https://developers.openai.com/api/docs/pricing",
  Anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  Google: "https://aistudio.google.com/docs/pricing",
  Mistral: "https://docs.mistral.ai/inference/pricing",
  DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing/",
  Groq: "https://console.groq.com/docs/models",
};

type Rates = {
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
  cacheRead?: number;
  cacheWrite?: number;
};

export type CatalogModel = {
  id: string;
  name: string;
  provider: keyof typeof sources;
  pricingUrl: string;
  rates: Rates;
  limits: readonly [context: number, output: number, input?: number];
  minimumCachePrefix?: number;
  cacheBlock?: number;
  batch?: number;
  longContext?: { above: number; rates: Rates };
  preview?: boolean;
};

function rates(inputUsdPerMillion: number, outputUsdPerMillion: number, cacheRead?: number, cacheWrite?: number): Rates {
  return { inputUsdPerMillion, outputUsdPerMillion, cacheRead, cacheWrite };
}

function openai<const Id extends string>(id: Id, name: string, input: number, output: number, read: number) {
  return {
    id, name, provider: "OpenAI", pricingUrl: sources.OpenAI,
    limits: [1_050_000, 128_000, 922_000] as const, minimumCachePrefix: 1_024, batch: 0.5,
    rates: rates(input, output, read, input * 1.25),
    longContext: { above: 272_000, rates: rates(input * 2, output * 1.5, read * 2, input * 2.5) },
  } satisfies CatalogModel;
}

function anthropic<const Id extends string>(
  id: Id, name: string, input: number, output: number, read: number, longContext?: CatalogModel["longContext"],
) {
  return {
    id, name, provider: "Anthropic", pricingUrl: sources.Anthropic,
    limits: [1_000_000, 128_000] as const, minimumCachePrefix: 512, batch: 0.5,
    rates: rates(input, output, read, input * 1.25), longContext,
  } satisfies CatalogModel;
}

export const catalog = [
  openai("gpt-6.3-astra", "GPT-6.3 Astra", 8, 40, 0.4),
  openai("gpt-6.2-sol", "GPT-6.2 Sol", 2, 10, 0.1),
  openai("gpt-6.1-terra", "GPT-6.1 Terra", 1, 5, 0.05),
  openai("gpt-6-luna", "GPT-6 Luna", 0.1, 0.5, 0.01),
  anthropic("claude-fable-5-2", "Claude Fable 5.2", 8, 40, 0.2),
  anthropic("claude-opus-5-5", "Claude Opus 5.5", 4, 20, 0.2),
  anthropic("claude-sonnet-5-5", "Claude Sonnet 5.5", 2, 10, 0.1),
  anthropic("claude-haiku-5-5", "Claude Haiku 5.5", 0.1, 0.5, 0.01, {
    above: 100_000, rates: rates(0.5, 2.5, 0.05, 0.625),
  }),
  {
    id: "gemini-4-carbon", name: "Gemini 4 Carbon", provider: "Google", pricingUrl: `${sources.Google}#gemini-4-carbon`,
    rates: rates(4, 20, 0.2), limits: [1_048_576, 1_000_000], minimumCachePrefix: 4_096, batch: 0.5,
  },
  {
    id: "gemini-4-neon", name: "Gemini 4 Neon", provider: "Google", pricingUrl: `${sources.Google}#gemini-4-neon`,
    rates: rates(3, 15, 0.15), limits: [1_048_576, 1_000_000], minimumCachePrefix: 4_096, batch: 0.5,
  },
  {
    id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", provider: "Google", pricingUrl: `${sources.Google}#gemini-4-hydrogen`,
    rates: rates(1.5, 7.5, 0.075), limits: [1_048_576, 1_000_000], minimumCachePrefix: 4_096, batch: 0.5,
  },
  {
    id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", provider: "Google", pricingUrl: `${sources.Google}#gemini-3.5-flash-lite`,
    rates: rates(0.3, 2.5), limits: [1_048_576, 65_536], batch: 0.5,
  },
  {
    id: "mistral-large-4", name: "Mistral Large 4", provider: "Mistral", pricingUrl: sources.Mistral,
    rates: rates(0.7, 2.1, 0.07), limits: [256_000, 32_768], minimumCachePrefix: 64, cacheBlock: 64, batch: 0.5,
  },
  {
    id: "mistral-small-4", name: "Mistral Small 4", provider: "Mistral", pricingUrl: sources.Mistral,
    rates: rates(0.15, 0.6), limits: [256_000, 32_768], batch: 0.5,
  },
  {
    id: "ministral-3b-2512", name: "Ministral 3 (3B)", provider: "Mistral", pricingUrl: sources.Mistral,
    rates: rates(0.1, 0.1), limits: [256_000, 32_768], batch: 0.5,
  },
  {
    id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", provider: "DeepSeek", pricingUrl: sources.DeepSeek,
    rates: rates(1.32, 3.96, 0.044), limits: [1_000_000, 384_000], minimumCachePrefix: 256,
  },
  {
    id: "deepseek-flash", name: "DeepSeek V4.1 Flash", provider: "DeepSeek", pricingUrl: sources.DeepSeek,
    rates: rates(0.3, 1.2, 0.006), limits: [1_000_000, 384_000], minimumCachePrefix: 256,
  },
  {
    id: "deepseek-v3.2-deepinfra", name: "DeepSeek V3.2 (via DeepInfra)", provider: "DeepSeek",
    pricingUrl: "https://deepinfra.com/deepseek-ai/DeepSeek-V3.2",
    rates: rates(0.26, 0.38, 0.13), limits: [163_840, 147_456], minimumCachePrefix: 1_024,
  },
  {
    id: "groq-gpt-oss-120b", name: "GPT-OSS 120B", provider: "Groq", pricingUrl: sources.Groq,
    rates: rates(0.33, 0.71, 0.165), limits: [131_072, 65_536], minimumCachePrefix: 1_024, batch: 0.5,
  },
  {
    id: "groq-qwen3.8-27b", name: "Qwen3.8 27B (preview)", provider: "Groq", pricingUrl: sources.Groq,
    rates: rates(0.8, 4), limits: [131_072, 16_384], preview: true,
  },
  {
    id: "groq-gpt-oss-20b", name: "GPT-OSS 20B", provider: "Groq", pricingUrl: sources.Groq,
    rates: rates(0.17, 0.36, 0.085), limits: [131_072, 65_536], minimumCachePrefix: 1_024, batch: 0.5,
  },
] as const satisfies readonly CatalogModel[];

export type Provider = CatalogModel["provider"];
export const providers = Array.from(new Set(catalog.map((model) => model.provider)));
export type ModelId = (typeof catalog)[number]["id"];
export type PricedModel = CatalogModel & { id: ModelId };

export function findModel(id: string): PricedModel | undefined {
  return catalog.find((model) => model.id === id);
}

export function ratesFor(model: CatalogModel, inputTokens: number): Rates {
  return model.longContext && inputTokens > model.longContext.above ? model.longContext.rates : model.rates;
}

export function fitsModel(model: CatalogModel, inputTokens: number, outputTokens: number) {
  const [context, maxOutput, maxInput = context] = model.limits;
  return inputTokens <= maxInput && outputTokens <= maxOutput && inputTokens + outputTokens <= context;
}
