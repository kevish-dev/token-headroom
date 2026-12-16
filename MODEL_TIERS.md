# Model tiers by task

**F** = Frontier, **G** = General, **E** = Economy. Placements are product judgments based on documented use cases and evaluation evidence. They are not a benchmark normalization or a quality guarantee. Evaluate any switch on your own prompts, especially structured extraction, retrieval grounding, and unattended actions. Report prices assume equal billed input and output token counts across models.

| Model | Chat | Extract | Summary | Code | RAG | Agentic | Evidence and judgment |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | F | F | F | F | F | F | Flagship for difficult coding, design, and professional workflows. Broad language-task placement is judgment. [Model card](https://developers.openai.com/api/docs/models/gpt-6.3-astra) |
| GPT-6.2 Sol | F | F | F | F | F | F | Documented for coding and multi-step workflows. Everyday language tiers reflect the provider’s generalist positioning. [Model selection](https://developers.openai.com/api/docs/guides/model-selection) |
| GPT-6.1 Terra | G | G | G | G | G | G | Provider suggests concise summaries and narrowly scoped fixes. Kept at General with no task-specific parity evidence. [Model selection](https://developers.openai.com/api/docs/guides/model-selection) |
| GPT-6 Luna | G | G | G | E | E | E | Focus on bounded requests and field extraction. Economy for complex retrieval, coding, and loops. [Model card](https://developers.openai.com/api/docs/models/gpt-6-luna) |
| Claude Fable 5.2 | F | F | F | F | F | F | Provider positions it for difficult reasoning and long-horizon work. Routine language categories are inferred. [Model guide](https://platform.claude.com/docs/en/models/overview) |
| Claude Opus 5.5 | F | F | F | F | F | F | Long-running agentic coding and knowledge work. Routine categories are inferred. [Model guide](https://platform.claude.com/docs/en/models/overview) |
| Claude Sonnet 5.5 | F | F | F | F | F | F | Balanced upper-tier generalist. Frontier implies membership in the upper band, not equivalence with Fable. [Model guide](https://platform.claude.com/docs/en/models/overview) |
| Claude Haiku 5.5 | G | G | G | E | G | E | Provider lists high-volume classification, extraction, and routing. Summarization/RAG placement is an estimate for ordinary text and retrieval. [Model guide](https://platform.claude.com/docs/en/models/overview) |
| Gemini 4 Carbon | F | F | F | F | F | F | Provider’s highest-capability tier. Broad placement is based on its general reasoning and tool support. [Model card](https://aistudio.google.com/docs/models/gemini-4-carbon) |
| Gemini 4 Neon | F | F | F | F | F | F | High-capability generalist with tool use and long context. Keep production parity separate from this tier. [Model card](https://aistudio.google.com/docs/models/gemini-4-neon) |
| Gemini 4 Hydrogen | G | G | G | G | G | G | Provider positions it for everyday coding and agents with long context. [Model card](https://aistudio.google.com/docs/models/gemini-4-hydrogen) |
| Gemini 3.5 Flash-Lite | G | G | G | E | E | E | Cost-efficient option for high-volume simple processing. Higher-risk code and retrieval are held at Economy. [Model card](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) |
| Mistral Large 4 | G | G | G | G | G | G | Broad instruction, reasoning, and tool capabilities. Cross-vendor parity is unverified. [Model card](https://docs.mistral.ai/models/mistral-large-4-0) |
| Mistral Small 4 | G | G | G | G | E | E | General instruction features support ordinary text and code. Keep autonomous and retrieval use cases conservative. [Model card](https://docs.mistral.ai/models/mistral-small-4-0-26-03) |
| Ministral 3 (3B) | E | E | E | E | E | E | Small model for efficiency and constrained tasks. Require a workload sample before upgrading its assigned tier. [Model card](https://docs.mistral.ai/models/ministral-3-3b-25-12) |
| DeepSeek V4 Pro | G | G | G | F | G | F | Provider’s V4 reasoning and coding-agent benchmarks support the upper band for code and sequential tools. Other tasks remain General. [Technical report](https://fe-static.deepseek.com/chat/transparency/deepseek-V4-model-card-EN.pdf) |
| DeepSeek V4.1 Flash | G | G | G | F | G | G | December coding-agent evaluations support coding placement. Agent workflows are kept at General given harness and benchmark variation. [Provider release](https://api-docs.deepseek.com/updates/) |
| Groq GPT-OSS 120B | G | G | G | G | G | G | Hosted open-weight reasoning model with function calling. General as the cross-provider comparison band. [Model card](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Groq Qwen3.8 27B | G | G | G | G | G | G | Preview hosted long-context model with structured output and tools. Preview models are excluded from switch recommendations. [Model listing](https://console.groq.com/docs/models) |
| Groq GPT-OSS 20B | E | G | E | E | E | E | Smaller reasoning model with structured output support. General extraction is a judgment for bounded schemas. [Model card](https://console.groq.com/docs/model/openai/gpt-oss-20b) |
