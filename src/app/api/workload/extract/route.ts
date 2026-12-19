import { z } from "zod";
import { intakeInputLimit, intakeResultSchema } from "@/lib/intake";
import { groqRequestBody } from "@/lib/intake-prompt";
import { reserveIntake } from "@/lib/intake-limits";
import { requestClient } from "@/lib/request-client";

export const runtime = "nodejs";
export const maxDuration = 40;

const maxBodyBytes = 8_192;
const intakeRequest = z.strictObject({
  description: z.string().max(intakeInputLimit).trim().min(1),
});
const upstreamResponse = z.object({
  choices: z.array(z.object({
    finish_reason: z.literal("stop"),
    message: z.object({ content: z.string(), refusal: z.null().optional() }),
  })).length(1),
});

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

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return fail("Send a JSON workload description.", 415);
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return fail("Description too large.", 413);
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Use the workload form directly.", 403);

  const input = await readIntakeRequest(request);
  if (!input) return fail(`Enter a description of 1 to ${intakeInputLimit.toLocaleString("en-US")} characters.`, 400);

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || process.env.INTAKE_ENABLED === "false") {
    return fail("AI extraction is unavailable. Enter your workload manually below.", 503);
  }

  const body = groqRequestBody(input.description);
  let release: Awaited<ReturnType<typeof reserveIntake>>;
  try {
    release = await reserveIntake(requestClient(request), Buffer.byteLength(body));
  } catch {
    return fail("AI extraction is temporarily unavailable. Enter your workload manually below.", 503);
  }
  if (!release) return fail("AI extraction is busy or at its limit. Enter your workload manually below or try later.", 429);

  const timeout = AbortSignal.timeout(20_000);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, timeout]),
      body,
    });
    if (!response.ok) return fail("Groq is unavailable. Enter your workload manually below.", 503);

    const reply = upstreamResponse.parse(await response.json());
    const result = intakeResultSchema.safeParse(JSON.parse(reply.choices[0].message.content));
    if (!result.success) {
      return fail("We couldn’t identify a valid workload. Add more detail or enter it manually below.", 422);
    }
    return Response.json(result.data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    if (timeout.aborted) return fail("Extraction took too long. Enter your workload manually below.", 504);
    return fail("Extraction failed. Enter your workload manually below.", 502);
  } finally {
    try {
      await release();
    } catch {
      // The shared lease expires even if the connection is lost here.
    }
  }
}
