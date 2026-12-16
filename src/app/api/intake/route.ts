import { isIP } from "node:net";
import { z } from "zod";
import { intakeInputLimit, intakeResultSchema } from "@/lib/intake";
import { intakePrompt } from "@/lib/intake-prompt";
import { reserveIntake } from "@/lib/intake-limits";

export const runtime = "nodejs";

const maxBodyBytes = 8_192;
const intakeRequest = z.strictObject({ description: z.string().trim().min(1).max(intakeInputLimit) });
const upstreamResponse = z.object({
  choices: z.array(z.object({
    finish_reason: z.literal("stop"),
    message: z.object({ content: z.string() }),
  })).min(1),
});

const { $schema: schemaVersion, ...responseSchema } = z.toJSONSchema(intakeResultSchema, { target: "draft-07" });
void schemaVersion;

function fail(message: string, status: number) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readIntakeRequest(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => {});
  }, 5_000);
  let bytes = 0;
  let json = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
    if (expired) return null;
    const parsed = intakeRequest.safeParse(JSON.parse(json + decoder.decode()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
}

function clientFor(request: Request) {
  const forwarded = request.headers.get("x-real-ip")?.trim();
  return process.env.INTAKE_TRUST_PROXY === "true" && forwarded && isIP(forwarded) ? forwarded : "local";
}

export async function POST(request: Request) {
  const baseUrl = process.env.LLAMA_BASE_URL;
  if (!baseUrl || process.env.INTAKE_ENABLED === "false") {
    return fail("Plain-English intake is unavailable. Enter your workload in the form below.", 503);
  }

  const input = await readIntakeRequest(request);
  if (!input) return fail(`Enter a description up to ${intakeInputLimit.toLocaleString("en-US")} characters.`, 400);

  const release = reserveIntake(clientFor(request));
  if (!release) return fail("Plain-English intake is busy or at its request limit. Use the form below or try again later.", 429);

  const timeout = AbortSignal.timeout(25_000);
  try {
    const upstream = await fetch(new URL("/v1/chat/completions", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.any([request.signal, timeout]),
      body: JSON.stringify({
        model: "token-headroom-intake",
        messages: [{ role: "system", content: intakePrompt }, { role: "user", content: input.description }],
        temperature: 0,
        max_tokens: 850,
        response_format: { type: "json_schema", schema: responseSchema },
      }),
    });
    if (!upstream.ok) return fail("The local model is unavailable. Enter your workload below.", 503);

    const reply = upstreamResponse.parse(await upstream.json());
    const result = intakeResultSchema.parse(JSON.parse(reply.choices[0].message.content));
    if (result.workloads.some((line) => [line.modelId, line.monthlyRequests, line.inputTokens, line.outputTokens, line.task].every((value) => value === null))) {
      return fail("The model could not identify a workload. Enter the details in the form below.", 422);
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    if (timeout.aborted) return fail("The local model took too long. Enter your workload below.", 504);
    return fail("The local model could not extract a valid workload. Enter your workload below.", 502);
  } finally {
    release();
  }
}
