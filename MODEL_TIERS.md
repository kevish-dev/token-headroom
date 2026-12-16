# Task-specific quality tiers

Evidence checked 2026-12-16. Regenerate with `npm run registry:docs`. Each cell gives the tier, benchmark key and observed score in that benchmark’s own units. The table links each model to its results on BenchLeader. The metric guide links the specialist leaderboards and methodology.

E means Economy, G means General, F means Frontier. A score at or above a cutoff qualifies. Below the General cutoff, the model stays in Economy. A dash prevents an indirect signal from qualifying as Frontier. These are product judgments. Price, model size and context length never determine the tier.

## Task matrix

| Model and results | Chat | Classification | Summary | Code | RAG | Agentic | Reasoning |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [GPT-6.3 Astra](https://www.benchleader.com/models/gpt-6-3-astra) | **F** text 1549 | **G** extraction 56.7 | **G** longQuery 1531 | **F** coding 48.4 | **G** routing 84.78 | **F** automation 76.2 | Strong conversational and code results. The longer-query rating gives only indirect evidence for summary quality. |
| [GPT-6.2 Sol](https://www.benchleader.com/models/gpt-6-2-sol) | **G** text 1466 | **G** extraction 46.7 | **F** memory 7 | **F** coding 44.4 | **G** routing 82.07 | **F** automation 71.3 | Coding and workflow results clear higher thresholds than the legal extraction and routing tests. |
| [GPT-6.1 Terra](https://www.benchleader.com/models/gpt-6-1-terra) | **G** text 1473 | **G** extraction 40 | **F** memory 7 | **F** coding 42.1 | **G** routing 83.7 | **G** automation 60.2 | The coding result narrowly clears the upper cutoff. Check repository-specific performance before a switch. |
| [GPT-6 Luna](https://www.benchleader.com/models/gpt-6-luna) | **G** text 1441 | **G** contact 75.6 | **E** memory 3 | **G** coding 25.2 | **G** routing 73.37 | **G** automation 53.2 | Contact-center classification is stronger than the small memory test suggests for conversation compaction. |
| [Claude Fable 5.2](https://www.benchleader.com/models/claude-fable-5-2) | **F** text 1507 | **F** extraction 66.7 | **F** memory 7 | **F** coding 48.8 | **F** routing 96.74 | **F** automation 76.4 | The upper bands are supported separately by extraction, routing, repository and workflow tasks. |
| [Claude Opus 5.5](https://www.benchleader.com/models/claude-opus-5-5) | **F** text 1504 | **F** extraction 76.7 | **F** memory 7 | **F** coding 46.9 | **F** routing 90.22 | **G** automation 69.5 | Strong legal extraction and database choice. Workflow performance falls just below the upper cutoff. |
| [Claude Sonnet 5.5](https://www.benchleader.com/models/claude-sonnet-5-5) | **G** text 1473 | **G** extraction 40 | **G** memory 6 | **G** coding 41.9 | **G** routing 85.33 | **F** automation 71.8 | Strong workflow execution. Repository work narrowly misses the upper coding band. |
| [Claude Haiku 5.5](https://www.benchleader.com/models/claude-haiku-5-5) | **G** text 1422 | **G** extraction 56.7 | **G** memory 6 | **G** coding 34.9 | **G** routing 76.09 | **G** automation 35.4 | Structured extraction and compaction support general use. Workflow results are close to the lower cutoff. |
| [Gemini 4 Carbon](https://www.benchleader.com/models/gemini-4-carbon) | **F** text 1528 | **F** extraction 60 | **F** memory 7 | **G** coding 40.6 | **F** routing 92.39 | **F** automation 77.8 | The legal result meets the extraction cutoff exactly. Code trails its workflow result. |
| [Gemini 4 Neon](https://www.benchleader.com/models/gemini-4-neon) | **F** text 1511 | **F** extraction 63.3 | **F** memory 7 | **F** coding 44.4 | **F** routing 92.39 | **F** automation 79.3 | Strong tool workflows and database choice agree with high text preference and extraction results. |
| [Gemini 4 Hydrogen](https://www.benchleader.com/models/gemini-4-hydrogen) | **G** text 1495 | **F** extraction 62.1 | **F** memory 7 | **G** coding 39 | **G** routing 89.13 | **F** automation 76.1 | Stronger bands on extraction and workflows than on repository changes or source selection. |
| [Gemini 3.5 Flash-Lite](https://www.benchleader.com/models/gemini-3-5-flash-lite) | **G** text 1455 | **G** contact 75.5 | **F** memory 7 | **E** coding 6 | **E** routing 67.93 | **E** automation 25 | Compaction and call-center classification are promising. Database choice and complex repository edits need evaluation. |
| [Mistral Large 4](https://www.benchleader.com/models/mistral-large-4) | **G** text 1425 | **G** extraction 40 | **G** longQuery 1426 | **E** coding 13.6 | **G** routing 78.8 | **G** automation 59.9 | Workflow and source selection support general use. Coding misses the general threshold. |
| [Mistral Small 4](https://www.benchleader.com/models/mistral-small-4) | **E** ifBench 48.2 | **G** email 98 | **G** factual 90.5 | **E** coding 0 | **E** lcr 49.7 | **E** automation 1 | Vectara supports short factual summaries with only 85.8% response rate. Instruction following is a weak dialogue proxy. |
| [Ministral 3 (3B)](https://www.benchleader.com/models/ministral-3-3b) | **E** ifBench 26.8 | **G** email 95 | **E** factual 75.8 | **E** liveCode 24.7 | **E** lcr 17 | **E** automation 0.7 | The email baseline supports bounded labels. Programming tasks, summary consistency and long-document scores suggest caution elsewhere. |
| [DeepSeek V4 Pro](https://www.benchleader.com/models/deepseek-v4-pro) | **G** text 1464 | **G** extraction 50 | **G** factual 91.4 | **G** coding 17.1 | **G** routing 74.46 | **G** automation 56.7 | Routing references 0813. Arena, Vectara, legal and code results are family-level proxies across revisions. |
| [DeepSeek V4.1 Flash](https://www.benchleader.com/models/deepseek-v4-1-flash-1214) | **G** index 41 | **G** routing 80.43 | **F** factual 95.8 | **G** coding 28.4 | **G** routing 80.43 | **F** automation 73.4 | 1214 has strong workflow results. Database routing doubles as a label-selection proxy. Both routing and summary data are for unsuffixed V4.1 Flash. |
| [DeepSeek V3.2 (via DeepInfra)](https://www.benchleader.com/models/deepseek-v3-2) | **G** text 1425 | **G** instruction 1421 | **G** factual 93.7 | **G** codeArena 1476 | **G** lcr 73.3 | **G** terminal 39.5 | Use the base model evaluations as proxies. DeepInfra quantization and decoding settings can change results. |
| [GPT-OSS 120B](https://www.benchleader.com/models/gpt-oss-120b) | **E** text 1352 | **G** ifBench 69 | **E** factual 85.8 | **E** coding 0 | **E** routing 27.17 | **E** automation 0.2 | IFBench supports constrained extraction. Summary and routing performance call for a local evaluation. |
| [Qwen3.8 27B (preview)](https://www.benchleader.com/models/qwen3-8-27b) | **G** text 1435 | **G** instruction 1423 | **G** longQuery 1443 | **E** coding 14.9 | **G** routing 73.91 | **G** automation 48.2 | Near the repository cutoff. Use for existing workload estimates only while this endpoint is in preview. |
| [GPT-OSS 20B](https://www.benchleader.com/models/gpt-oss-20b) | **E** text 1318 | **G** ifBench 65.1 | **E** longQuery 1303 | **E** codeArena 1368 | **E** lcr 34.7 | **E** automation 0.2 | IFBench is a signal for constrained extraction. Strict JSON still needs value validation and human review. |

## Cutoffs and evidence

The upper cutoffs separate strong observed runs from the middle of this snapshot. General marks candidates worth evaluating on routine inputs. An indirect proxy can support General where direct evidence is sparse. Close calls and specialized workloads need a replay on the buyer’s own examples.

| Metric key | Source | General | Frontier | Scope |
| --- | --- | ---: | ---: | --- |
| automation | [AutomationBench](https://artificialanalysis.ai/evaluations/automationbench-aa/) | 35 | 70 | SaaS workflow objectives achieved (%). |
| codeArena | [Arena Coding](https://arena.ai/leaderboard/chat/text/coding) | 1400 | — | Human coding preferences when a matching FrontierCode run was unavailable. |
| coding | [FrontierCode 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0) | 15 | 42 | Repository changes that meet merge criteria (%). |
| contact | [Contact center classification](https://arxiv.org/pdf/2611.22949#page=4) | 70 | 85 | Mean exact match across six zero-shot classification tasks (%), Table 2. |
| email | [Benchable email baseline](https://www.directia.fr/benchmark-benchable-email-classification-baseline/) | 90 | — | Six-category email label accuracy (%), an easier classification test. |
| extraction | [Legal Benchmarks](https://www.legalbenchmarks.ai/ai-info) | 40 | 60 | Strict document extraction pass rate (%). A proxy for structured classification. |
| factual | [Vectara](https://github.com/vectara/hallucination-leaderboard) | 90 | 95 | Short summaries with factual consistency (%). Omits coverage and style. |
| ifBench | [IFBench](https://huggingface.co/datasets/allenai/IFBench_test) | 50 | — | Unseen instruction constraints (%), a weak proxy for dialogue or extraction. |
| index | [AA Intelligence Index](https://artificialanalysis.ai/leaderboards/models) | 25 | — | Broad capability at max effort. Weak evidence for conversation on the December Flash build. |
| instruction | [Arena Instruction Following](https://arena.ai/leaderboard/chat/text/instruction-following) | 1400 | — | Constraint following in user preferences, an indirect extraction signal. |
| lcr | [AA-LCR](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) | 60 | — | Reasoning over long documents (%), used as a proxy for answering from context. |
| liveCode | [LiveCodeBench](https://livecodebench.github.io/) | 40 | — | Programming exercises (%). Partial evidence for real repository changes. |
| longQuery | [Arena Longer Queries](https://arena.ai/leaderboard/chat/text/longer-query) | 1400 | — | Preference on longer inputs, a weak proxy for condensation. |
| memory | [Moreflow](https://moreflow.io/en/evals/memory) | 6 | 7 | Summary and memory cases passed out of eight. Small suite with one run per model. |
| routing | [AIMultiple](https://aimultiple.com/agentic-rag) | 70 | 90 | SQL database selection on 184 hard cases (%). Tests source choice, only one part of RAG. |
| terminal | [Terminal-Bench 2.0](https://www.tbench.ai/leaderboard/terminal-bench/2.0) | 30 | — | Terminal task success (%) for an older model with no comparable workflow result. |
| text | [Text Arena](https://arena.ai/leaderboard/chat/text) | 1400 | 1500 | Preference rating for conversation. |

## Interpretation

Text and instruction ratings come from Arena preferences. FrontierCode 2.0 and AutomationBench refer to the Artificial Analysis versions. Use the model links to inspect reasoning settings. GPT and Claude workflow and repository results generally use max effort, Gemini 4 Carbon high and Neon and Hydrogen xhigh. Arena may use a different setting. A zero is a reported score.

Legal document extraction, email triage and contact-center classification have different difficulty. Summary memory includes conversational recall, while Vectara measures factual consistency among returned summaries. The AIMultiple test evaluates database choice. Source selection and long-document reasoning each cover only part of an end-to-end RAG system.

Hosted checkpoints, quantization and prompting can differ from benchmark runs. DeepSeek’s unsuffixed Flash results are proxies for the December build. Hosted open-weight scores describe the model family. Preview entries are excluded from switch and routing suggestions. Validate on representative queries before moving traffic.
