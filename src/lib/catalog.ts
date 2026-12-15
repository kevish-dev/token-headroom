export const pricingCheckedOn = "2026-12-15";

const openaiPricing = "https://developers.openai.com/api/docs/pricing";
const anthropicPricing = "https://platform.claude.com/docs/en/about-claude/pricing";

export const catalog = [
  { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", provider: "OpenAI", inputUsdPerMillion: 8, outputUsdPerMillion: 40, pricingUrl: openaiPricing },
  { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", provider: "OpenAI", inputUsdPerMillion: 2, outputUsdPerMillion: 10, pricingUrl: openaiPricing },
  { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", provider: "OpenAI", inputUsdPerMillion: 1, outputUsdPerMillion: 5, pricingUrl: openaiPricing },
  { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "OpenAI", inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.5, pricingUrl: openaiPricing },
  { id: "claude-opus-5-5", name: "Claude Opus 5.5", provider: "Anthropic", inputUsdPerMillion: 4, outputUsdPerMillion: 20, pricingUrl: anthropicPricing },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", provider: "Anthropic", inputUsdPerMillion: 2, outputUsdPerMillion: 10, pricingUrl: anthropicPricing },
] as const;

export type ModelId = (typeof catalog)[number]["id"];

export function findModel(id: string) {
  return catalog.find((model) => model.id === id);
}
