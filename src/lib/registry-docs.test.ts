import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { catalog, pricingCheckedOn } from "./catalog";
import { grade, metrics } from "./registry/benchmarks";

function renderPricing(date: string) {
  const lines = [
    "# Text pricing and model limits",
    "",
    `Verified ${date}. Values in USD per million tokens. These are standard global rates for the listed host. Regenerate both source guides with \`npm run registry:docs\` after reviewing provider updates.`,
    "",
    "The worksheet keeps stable internal keys. The linked API IDs identify the actual deployments. The base case uses uncached input, no regional premium and no tools, media, storage, taxes or negotiated discounts. The optimizer assumes the default write duration and an 80% hit rate for eligible prefixes.",
    "",
    "## Standard rates and limits",
    "",
    "A shared window includes output. A dash for output means no separate maximum was verified. A separate input limit is enforced independently. K and M in abbreviated provider limits are interpreted conservatively as 1,000 and 1,000,000. Gemini 4 uses synchronous limits unless long decode is selected explicitly.",
    "",
    "| Provider group | Host API ID | Shared / input / output tokens | Input | Output | Cache read | Default / extended write | Batch input / output |",
    "| --- | --- | --- | ---: | ---: | ---: | --- | --- |",
  ];
  for (const m of catalog) {
    const { limits: l, rates: r, batch: b } = m;
    const limit = [l.context, l.input, l.output].map((n) => n ?? "—").join(" / ");
    const link = `[\`${m.apiId}\`](${m.modelUrl})${m.preview ? " (preview)" : ""}`;
    const writes = m.cache ? `${r.cacheWrite ?? "standard"} / ${r.extendedWrite ?? "—"}` : "—";
    const batch = b ? [r.inputUsdPerMillion, r.outputUsdPerMillion].map((n) => Number((n * b.multiplier).toPrecision(12))).join(" / ") : "—";
    lines.push(`| ${m.provider}${m.host ? " via " + m.host : ""} | ${link} | ${limit} | [${r.inputUsdPerMillion}](${m.pricingUrl}) | ${r.outputUsdPerMillion} | ${r.cacheRead ?? "—"} | ${writes} | ${batch} |`);
  }
  lines.push(
    "",
    "## Conditional rates",
    "",
    "A long band applies to the entire request above the threshold. The optimizer uses peak pricing for DeepSeek. Its off-peak schedule is available to callers with known timing. Peak is Monday to Friday 01:00–04:00 and 06:00–10:00 UTC, except Chinese public holidays. All other periods are off-peak.",
    "",
    "| Model | Condition | Input | Output | Cache read | Default write | Extended write |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const m of catalog) {
    const r = m.longContext?.rates ?? m.offPeak;
    if (!r) continue;
    const condition = m.longContext ? `Input > ${m.longContext.above}` : "Off-peak";
    lines.push(`| [${m.name}](${m.pricingUrl}) | ${condition} | ${r.inputUsdPerMillion} | ${r.outputUsdPerMillion} | ${r.cacheRead ?? "—"} | ${r.cacheWrite ?? "standard"} | ${r.extendedWrite ?? "—"} |`);
  }
  lines.push(
    "",
    "## Cache and batch policy",
    "",
    "A standard write is billed as ordinary input. A priced write replaces the input rate for that prefix. A combined batch multiplier applies to the selected price band, including cache reads and writes. Exclusive and unverified combinations receive no extra cache credit on a batch. Missing prices never earn a discount.",
    "",
    "A cutoff marked estimated is a modeling assumption. With no published minimum the estimate treats any positive whole prefix as potentially reusable, subject to matching the host’s requirements. Hits are never guaranteed.",
    "",
    "| Model | Cache eligibility and retention | Batch multiplier and cache policy | Conditions |",
    "| --- | --- | --- | --- |",
  );
  for (const m of catalog) {
    const { cache: c, batch: b } = m;
    const threshold = c?.minimum ?? (c?.estimateMinimum ? `${c.estimateMinimum} estimated` : "unspecified");
    const cache = c ? `[${c.mode}](${c.source}), minimum ${threshold}, ${c.retention}${c.extendedRetention ? " / " + c.extendedRetention : ""}` : "No rate used";
    const batch = b ? `[${b.multiplier}×](${b.source}), ${b.cache}` : "No rate used";
    lines.push(`| ${m.name} | ${cache} | ${batch} | ${m.notes} |`);
  }
  lines.push(
    "",
    "DeepSeek’s [direct list](https://api-docs.deepseek.com/quick_start/pricing/) contains two distinct chat models. V3.2 is billed by DeepInfra. Retired aliases are excluded. Groq’s Qwen preview is available for baseline estimates only. See the supported lists for [Groq caching](https://console.groq.com/docs/prompt-caching) and [Groq Batch](https://console.groq.com/docs/batch).",
    "",
    "The [Gemini long-decode guide](https://aistudio.google.com/docs/long-decode) explains the shared 1,048,576-token window. [Mistral’s context policy](https://docs.mistral.ai/resources/known-limitations) counts both directions. Meterline’s 20% scenario is a fictional assumption from the brief.",
  );
  return lines.join("\n") + "\n";
}

function renderTiers(date: string) {
  const lines = [
    "# Task-specific quality tiers",
    "",
    `Evidence checked ${date}. Regenerate with \`npm run registry:docs\`. Each cell gives the tier, benchmark key and observed score in that benchmark’s own units. The table links each model to its results on BenchLeader. The metric guide links the specialist leaderboards and methodology.`,
    "",
    "E means Economy, G means General, F means Frontier. A score at or above a cutoff qualifies. Below the General cutoff, the model stays in Economy. A dash prevents an indirect signal from qualifying as Frontier. These are product judgments. Price, model size and context length never determine the tier.",
    "",
    "## Task matrix",
    "",
    "| Model and results | Chat | Classification | Summary | Code | RAG | Agentic | Reasoning |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const m of catalog) {
    const cells = Object.values(m.benchmarks).map(([key, score]) => {
      const label = ["", "E", "G", "F"][grade([key, score])];
      return `**${label}** ${key} ${score}`;
    });
    lines.push(`| [${m.name}](${m.evidence[0]}) | ${cells.join(" | ")} | ${m.rationale} |`);
  }
  lines.push(
    "",
    "## Cutoffs and evidence",
    "",
    "The upper cutoffs separate strong observed runs from the middle of this snapshot. General marks candidates worth evaluating on routine inputs. An indirect proxy can support General where direct evidence is sparse. Close calls and specialized workloads need a replay on the buyer’s own examples.",
    "",
    "| Metric key | Source | General | Frontier | Scope |",
    "| --- | --- | ---: | ---: | --- |",
  );
  for (const key of Object.keys(metrics).sort()) {
    const metric = metrics[key as keyof typeof metrics];
    lines.push(`| ${key} | [${metric.name}](${metric.url}) | ${metric.general} | ${metric.frontier ?? "—"} | ${metric.meaning} |`);
  }
  lines.push(
    "",
    "## Interpretation",
    "",
    "Text and instruction ratings come from Arena preferences. FrontierCode 2.0 and AutomationBench refer to the Artificial Analysis versions. Use the model links to inspect reasoning settings. GPT and Claude workflow and repository results generally use max effort, Gemini 4 Carbon high and Neon and Hydrogen xhigh. Arena may use a different setting. A zero is a reported score.",
    "",
    "Legal document extraction, email triage and contact-center classification have different difficulty. Summary memory includes conversational recall, while Vectara measures factual consistency among returned summaries. The AIMultiple test evaluates database choice. Source selection and long-document reasoning each cover only part of an end-to-end RAG system.",
    "",
    "Hosted checkpoints, quantization and prompting can differ from benchmark runs. DeepSeek’s unsuffixed Flash results are proxies for the December build. Hosted open-weight scores describe the model family. Preview entries are excluded from switch and routing suggestions. Validate on representative queries before moving traffic.",
  );
  return lines.join("\n") + "\n";
}

it("keeps the published price schedules in sync with the registry", async () => {
  const path = fileURLToPath(new URL("../../PRICING_SOURCES.md", import.meta.url));
  await expect(renderPricing(pricingCheckedOn)).toMatchFileSnapshot(path);
});

it("keeps the task evidence and scoring policy in sync with the registry", async () => {
  const path = fileURLToPath(new URL("../../MODEL_TIERS.md", import.meta.url));
  await expect(renderTiers(pricingCheckedOn)).toMatchFileSnapshot(path);
});
