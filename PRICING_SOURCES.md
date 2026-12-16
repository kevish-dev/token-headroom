# Pricing sources

Rates checked **2026-12-16**, in USD per million text tokens. Baseline uses ordinary uncached, synchronous pricing at the given average input length. Estimated comparisons assume equivalent billed token counts between providers, including any reasoning tokens in the supplied output average. Actual tokenization, volume, discounts, latency, and prompt-length distributions can change costs. Taxes, tools, region premiums, and explicit Gemini cache storage are excluded.

| Provider | Model | Standard input / output | Cache read / write | Batch multiplier |
| --- | --- | ---: | ---: | ---: |
| OpenAI | GPT-6.3 Astra | 8 / 40 | 0.40 / 10 | 0.50 |
| OpenAI | GPT-6.2 Sol | 2 / 10 | 0.10 / 2.50 | 0.50 |
| OpenAI | GPT-6.1 Terra | 1 / 5 | 0.05 / 1.25 | 0.50 |
| OpenAI | GPT-6 Luna | 0.10 / 0.50 | 0.01 / 0.125 | 0.50 |
| Anthropic | Claude Fable 5.2 | 8 / 40 | 0.20 / 10 | 0.50 |
| Anthropic | Claude Opus 5.5 | 4 / 20 | 0.20 / 5 | 0.50 |
| Anthropic | Claude Sonnet 5.5 | 2 / 10 | 0.10 / 2.50 | 0.50 |
| Anthropic | Claude Haiku 5.5 | 0.10 / 0.50 | 0.01 / 0.125 | 0.50 |
| Google | Gemini 4 Carbon | 4 / 20 | 0.20 / standard | 0.50 |
| Google | Gemini 4 Neon | 3 / 15 | 0.15 / standard | 0.50 |
| Google | Gemini 4 Hydrogen | 1.50 / 7.50 | 0.075 / standard | 0.50 |
| Google | Gemini 3.5 Flash-Lite | 0.30 / 2.50 | Omitted from estimate | 0.50 |
| Mistral | Mistral Large 4 | 0.70 / 2.10 | 0.07 / standard | 0.50 |
| Mistral | Mistral Small 4 | 0.15 / 0.60 | Omitted from estimate | 0.50 |
| Mistral | Ministral 3 (3B) | 0.10 / 0.10 | Omitted from estimate | 0.50 |
| DeepSeek | V4 Pro 0813 | 1.32 / 3.96 | 0.044 / standard | Omitted |
| DeepSeek | V4.1 Flash 1214 | 0.30 / 1.20 | 0.006 / standard | Omitted |
| DeepSeek | V3.2 (via DeepInfra) | 0.26 / 0.38 | 0.13 / standard | Omitted |
| Groq | GPT-OSS 120B | 0.33 / 0.71 | 0.165 / standard | 0.50 |
| Groq | Qwen3.8 27B (preview) | 0.80 / 4.00 | Omitted | Omitted |
| Groq | GPT-OSS 20B | 0.17 / 0.36 | 0.085 / standard | 0.50 |

- OpenAI uses the 30-minute cache write rate. Above 272,000 input tokens, double standard input and both cache rates and multiply output by 1.5 for the whole request. [Pricing](https://developers.openai.com/api/docs/pricing) · [Caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Long-context example](https://developers.openai.com/api/docs/models/gpt-6.3-astra)
- Anthropic uses the five-minute cache write rate. Above 100,000 input tokens, Haiku uses 0.50 input, 2.50 output, 0.05 cache reads, and 0.625 cache writes. [Pricing and batch rates](https://platform.claude.com/docs/en/about-claude/pricing) · [Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- Google uses implicit caching for Gemini 4 under the rates in effect on the check date. There is a published January 2027 write-fee change. [Pricing](https://aistudio.google.com/docs/pricing) · [Caching](https://aistudio.google.com/docs/caching)
- Mistral models without a listed cache rate in the standard model table get no cache credit. Large 4 credit uses whole 64-token blocks. [Pricing](https://docs.mistral.ai/inference/pricing) · [Batch](https://docs.mistral.ai/inference/batch-processing) · [Caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching)
- DeepSeek’s direct API serves V4 Pro and V4.1 Flash. Estimates use their peak prices because request times are unknown. The estimator assumes a 256-token minimum repeated prefix. [Pricing and available models](https://api-docs.deepseek.com/quick_start/pricing/) · [Caching](https://api-docs.deepseek.com/guides/kv_cache/)
- DeepSeek V3.2 is grouped with DeepSeek and billed by **DeepInfra**. Its standard FP4 endpoint has a 163,840-token context window. We use the 147,456-token output ceiling listed for the DeepInfra route on OpenRouter. The estimate assumes a 1,024-token minimum repeated prefix and excludes Flex pricing. [DeepInfra model and pricing](https://deepinfra.com/deepseek-ai/DeepSeek-V3.2) · [Route limits](https://openrouter.ai/api/v1/models/deepseek/deepseek-v3.2/endpoints)
- Groq covers open-weight models. Preview Qwen can be used for a current cost estimate and is excluded from switch recommendations. GPT-OSS cache credits use a conservative 1,024-token prefix threshold. [Model prices](https://console.groq.com/docs/models) · [Batch](https://console.groq.com/docs/batch) · [Caching](https://console.groq.com/docs/prompt-caching)

Meterline’s extra committed-capacity scenario uses the assignment’s fictional 20% rate, separate from published API pricing.
