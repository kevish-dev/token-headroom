# Text pricing and model limits

Verified 2026-12-16. Values in USD per million tokens. These are standard global rates for the listed host. Regenerate both source guides with `npm run registry:docs` after reviewing provider updates.

The worksheet keeps stable internal keys. The linked API IDs identify the actual deployments. The base case uses uncached input, no regional premium and no tools, media, storage, taxes or negotiated discounts. The optimizer assumes the default write duration and an 80% hit rate for eligible prefixes.

## Standard rates and limits

A shared window includes output. A dash for output means no separate maximum was verified. A separate input limit is enforced independently. K and M in abbreviated provider limits are interpreted conservatively as 1,000 and 1,000,000. Gemini 4 uses synchronous limits unless long decode is selected explicitly.

| Provider group | Host API ID | Shared / input / output tokens | Input | Output | Cache read | Default / extended write | Batch input / output |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| OpenAI | [`gpt-6.3-astra`](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | 1050000 / 922000 / 128000 | [8](https://developers.openai.com/api/docs/pricing) | 40 | 0.4 | 10 / 20 | 4 / 20 |
| OpenAI | [`gpt-6.2-sol`](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | 1050000 / 922000 / 128000 | [2](https://developers.openai.com/api/docs/pricing) | 10 | 0.1 | 2.5 / 5 | 1 / 5 |
| OpenAI | [`gpt-6.1-terra`](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | 1050000 / — / 128000 | [1](https://developers.openai.com/api/docs/pricing) | 5 | 0.05 | 1.25 / 2.5 | 0.5 / 2.5 |
| OpenAI | [`gpt-6-luna`](https://developers.openai.com/api/docs/models/gpt-6-luna) | 1050000 / — / 128000 | [0.1](https://developers.openai.com/api/docs/pricing) | 0.5 | 0.01 | 0.125 / 0.25 | 0.05 / 0.25 |
| Anthropic | [`claude-fable-5-2`](https://platform.claude.com/docs/en/models/overview) | 1000000 / — / 128000 | [8](https://platform.claude.com/docs/en/about-claude/pricing) | 40 | 0.2 | 10 / 16 | 4 / 20 |
| Anthropic | [`claude-opus-5-5`](https://platform.claude.com/docs/en/models/overview) | 1000000 / — / 128000 | [4](https://platform.claude.com/docs/en/about-claude/pricing) | 20 | 0.2 | 5 / 8 | 2 / 10 |
| Anthropic | [`claude-sonnet-5-5`](https://platform.claude.com/docs/en/models/overview) | 1000000 / — / 128000 | [2](https://platform.claude.com/docs/en/about-claude/pricing) | 10 | 0.1 | 2.5 / 4 | 1 / 5 |
| Anthropic | [`claude-haiku-5-5`](https://platform.claude.com/docs/en/models/overview) | 1000000 / — / 128000 | [0.1](https://platform.claude.com/docs/en/about-claude/pricing) | 0.5 | 0.01 | 0.125 / 0.2 | 0.05 / 0.25 |
| Google | [`gemini-4-carbon`](https://aistudio.google.com/docs/models/gemini-4-carbon) | 1048576 / — / 65536 | [4](https://aistudio.google.com/docs/pricing#gemini-4-carbon) | 20 | 0.2 | standard / — | 2 / 10 |
| Google | [`gemini-4-neon`](https://aistudio.google.com/docs/models/gemini-4-neon) | 1048576 / — / 65536 | [3](https://aistudio.google.com/docs/pricing#gemini-4-neon) | 15 | 0.15 | standard / — | 1.5 / 7.5 |
| Google | [`gemini-4-hydrogen`](https://aistudio.google.com/docs/models/gemini-4-hydrogen) | 1048576 / — / 65536 | [1.5](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) | 7.5 | 0.075 | standard / — | 0.75 / 3.75 |
| Google | [`gemini-3.5-flash-lite`](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) | — / 1048576 / 65536 | [0.3](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) | 2.5 | 0.03 | standard / — | 0.15 / 1.25 |
| Mistral | [`mistral-large-4-0`](https://docs.mistral.ai/models/mistral-large-4-0) | 1000000 / — / — | [0.7](https://docs.mistral.ai/inference/pricing) | 2.1 | 0.07 | standard / — | 0.35 / 1.05 |
| Mistral | [`mistral-small-2603`](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | 256000 / — / — | [0.15](https://docs.mistral.ai/inference/pricing) | 0.6 | — | — | 0.075 / 0.3 |
| Mistral | [`ministral-3b-2512`](https://docs.mistral.ai/models/ministral-3-3b-25-12) | 256000 / — / — | [0.1](https://docs.mistral.ai/inference/pricing) | 0.1 | — | — | 0.05 / 0.05 |
| DeepSeek | [`deepseek-v4-pro`](https://api-docs.deepseek.com/quick_start/pricing/) | 1000000 / — / 384000 | [1.32](https://api-docs.deepseek.com/quick_start/pricing/) | 3.96 | 0.044 | standard / — | — |
| DeepSeek | [`deepseek-flash`](https://api-docs.deepseek.com/quick_start/pricing/) | 1000000 / — / 384000 | [0.3](https://api-docs.deepseek.com/quick_start/pricing/) | 1.2 | 0.006 | standard / — | — |
| DeepSeek via DeepInfra | [`deepseek-ai/DeepSeek-V3.2`](https://deepinfra.com/deepseek-ai/DeepSeek-V3.2/api) | 163840 / — / — | [0.26](https://deepinfra.com/deepseek-ai/DeepSeek-V3.2) | 0.38 | 0.13 | standard / — | 0.208 / 0.304 |
| Groq | [`openai/gpt-oss-120b`](https://console.groq.com/docs/model/openai/gpt-oss-120b) | 131072 / — / 65536 | [0.33](https://console.groq.com/docs/models) | 0.71 | 0.165 | standard / — | 0.165 / 0.355 |
| Groq | [`qwen/qwen3.8-27b`](https://console.groq.com/docs/model/qwen/qwen3.8-27b) (preview) | 131072 / — / 16384 | [0.8](https://console.groq.com/docs/models) | 4 | — | — | — |
| Groq | [`openai/gpt-oss-20b`](https://console.groq.com/docs/model/openai/gpt-oss-20b) | 131072 / — / 65536 | [0.17](https://console.groq.com/docs/models) | 0.36 | 0.085 | standard / — | 0.085 / 0.18 |

## Conditional rates

A long band applies to the entire request above the threshold. The optimizer uses peak pricing for DeepSeek. Its off-peak schedule is available to callers with known timing. Peak is Monday to Friday 01:00–04:00 and 06:00–10:00 UTC, except Chinese public holidays. All other periods are off-peak.

| Model | Condition | Input | Output | Cache read | Default write | Extended write |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/pricing) | Input > 272000 | 16 | 60 | 0.8 | 20 | 40 |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/pricing) | Input > 272000 | 4 | 15 | 0.2 | 5 | 10 |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/pricing) | Input > 272000 | 2 | 7.5 | 0.1 | 2.5 | 5 |
| [GPT-6 Luna](https://developers.openai.com/api/docs/pricing) | Input > 272000 | 0.2 | 0.75 | 0.02 | 0.25 | 0.5 |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | Input > 100000 | 0.5 | 2.5 | 0.05 | 0.625 | 1 |
| [DeepSeek V4 Pro](https://api-docs.deepseek.com/quick_start/pricing/) | Off-peak | 0.66 | 1.98 | 0.022 | standard | — |
| [DeepSeek V4.1 Flash](https://api-docs.deepseek.com/quick_start/pricing/) | Off-peak | 0.15 | 0.6 | 0.003 | standard | — |

## Cache and batch policy

A standard write is billed as ordinary input. A priced write replaces the input rate for that prefix. A combined batch multiplier applies to the selected price band, including cache reads and writes. Exclusive and unverified combinations receive no extra cache credit on a batch. Missing prices never earn a discount.

A cutoff marked estimated is a modeling assumption. With no published minimum the estimate treats any positive whole prefix as potentially reusable, subject to matching the host’s requirements. Hits are never guaranteed.

| Model | Cache eligibility and retention | Batch multiplier and cache policy | Conditions |
| --- | --- | --- | --- |
| GPT-6.3 Astra | [automatic](https://developers.openai.com/api/docs/guides/prompt-caching), minimum 1024, 30 min / 12 h | [0.5×](https://developers.openai.com/api/docs/pricing), combined | Exact prefix. Use an explicit breakpoint to isolate writes to the shared prefix. The long band replaces all rates on the request. |
| GPT-6.2 Sol | [automatic](https://developers.openai.com/api/docs/guides/prompt-caching), minimum 1024, 30 min / 12 h | [0.5×](https://developers.openai.com/api/docs/pricing), combined | Exact prefix. Use an explicit breakpoint to isolate writes to the shared prefix. The long band replaces all rates on the request. |
| GPT-6.1 Terra | [automatic](https://developers.openai.com/api/docs/guides/prompt-caching), minimum 1024, 30 min / 12 h | [0.5×](https://developers.openai.com/api/docs/pricing), combined | Exact prefix. Use an explicit breakpoint to isolate writes to the shared prefix. The long band replaces all rates on the request. |
| GPT-6 Luna | [automatic](https://developers.openai.com/api/docs/guides/prompt-caching), minimum 1024, 30 min / 12 h | [0.5×](https://developers.openai.com/api/docs/pricing), combined | Exact prefix. Use an explicit breakpoint to isolate writes to the shared prefix. The long band replaces all rates on the request. |
| Claude Fable 5.2 | [explicit](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), minimum 512, 5 min / 1 h | [0.5×](https://platform.claude.com/docs/en/about-claude/pricing), combined | Opt in via cache_control. Reads refresh the TTL. |
| Claude Opus 5.5 | [explicit](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), minimum 512, 5 min / 1 h | [0.5×](https://platform.claude.com/docs/en/about-claude/pricing), combined | Opt in via cache_control. Reads refresh the TTL. |
| Claude Sonnet 5.5 | [explicit](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), minimum 512, 5 min / 1 h | [0.5×](https://platform.claude.com/docs/en/about-claude/pricing), combined | Opt in via cache_control. Reads refresh the TTL. |
| Claude Haiku 5.5 | [explicit](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), minimum 512, 5 min / 1 h | [0.5×](https://platform.claude.com/docs/en/about-claude/pricing), combined | Opt in via cache_control. Reads refresh the TTL. Count cached reads and writes toward the whole-request long band. |
| Gemini 4 Carbon | [automatic](https://aistudio.google.com/docs/caching), minimum 4096, best effort, up to 24 h | [0.5×](https://aistudio.google.com/docs/models/gemini-4-carbon), combined | Shared window includes thinking. Standard synchronous output only. Recheck the announced 1.25× cache write change on 2027-01-12. |
| Gemini 4 Neon | [automatic](https://aistudio.google.com/docs/caching), minimum 4096, best effort, up to 24 h | [0.5×](https://aistudio.google.com/docs/models/gemini-4-neon), combined | Shared window includes thinking. Standard synchronous output only. Recheck the announced 1.25× cache write change on 2027-01-12. |
| Gemini 4 Hydrogen | [automatic](https://aistudio.google.com/docs/caching), minimum 4096, best effort, up to 24 h | [0.5×](https://aistudio.google.com/docs/models/gemini-4-hydrogen), combined | Shared window includes thinking. Standard synchronous output only. Recheck the announced 1.25× cache write change on 2027-01-12. |
| Gemini 3.5 Flash-Lite | [automatic](https://aistudio.google.com/docs/caching), minimum 4096 estimated, best effort, up to 24 h | [0.5×](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), combined | Implicit estimates use the Gemini 3 family floor. The model-specific minimum is unconfirmed. Explicit cache storage ($1 per million token-hours) is outside this estimate. |
| Mistral Large 4 | [keyed](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching), minimum 64, best effort | [0.5×](https://docs.mistral.ai/inference/batch-processing), unverified | Only whole 64-token blocks qualify. Use prompt_cache_key. No batch and cache stacking assumed. |
| Mistral Small 4 | No rate used | [0.5×](https://docs.mistral.ai/inference/batch-processing), unverified | No published cached input price. No cache discount applied. |
| Ministral 3 (3B) | No rate used | [0.5×](https://docs.mistral.ai/inference/batch-processing), unverified | No published cached input price. No cache discount applied. |
| DeepSeek V4 Pro | [prefix-units](https://api-docs.deepseek.com/guides/kv_cache/), minimum unspecified, hours to days, best effort | No rate used | Pro 0813. Peak by default. Only a complete persisted unit qualifies. No batch price listed. |
| DeepSeek V4.1 Flash | [prefix-units](https://api-docs.deepseek.com/guides/kv_cache/), minimum unspecified, hours to days, best effort | No rate used | Flash 1214. Peak by default. Only a complete persisted unit qualifies. No batch price listed. |
| DeepSeek V3.2 (via DeepInfra) | [automatic](https://docs.deepinfra.com/chat/prompt-caching), minimum unspecified, best effort | [0.8×](https://docs.deepinfra.com/batch/introduction), unverified | DeepInfra standard endpoint. Flex excluded. No separately documented output cap or prefix threshold. |
| GPT-OSS 120B | [automatic](https://console.groq.com/docs/prompt-caching), minimum 1024 estimated, 2 h idle | [0.5×](https://console.groq.com/docs/batch), exclusive | Cache read rate is 50% of input before display rounding. Use the conservative end of Groq’s 128–1,024 token range. |
| Qwen3.8 27B (preview) | No rate used | No rate used | Preview. Absent from the current cache and batch support lists. |
| GPT-OSS 20B | [automatic](https://console.groq.com/docs/prompt-caching), minimum 1024 estimated, 2 h idle | [0.5×](https://console.groq.com/docs/batch), exclusive | Cache read rate is 50% of input before display rounding. Use the conservative end of Groq’s 128–1,024 token range. |

DeepSeek’s [direct list](https://api-docs.deepseek.com/quick_start/pricing/) contains two distinct chat models. V3.2 is billed by DeepInfra. Retired aliases are excluded. Groq’s Qwen preview is available for baseline estimates only. See the supported lists for [Groq caching](https://console.groq.com/docs/prompt-caching) and [Groq Batch](https://console.groq.com/docs/batch).

The [Gemini long-decode guide](https://aistudio.google.com/docs/long-decode) explains the shared 1,048,576-token window. [Mistral’s context policy](https://docs.mistral.ai/resources/known-limitations) counts both directions. Meterline’s 20% scenario is a fictional assumption from the brief.
