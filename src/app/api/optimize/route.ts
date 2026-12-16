import { z } from "zod";
import { optimizationCapabilities, optimizeWorkloads } from "@/lib/optimizer";
import { workloadsSchema } from "@/lib/workloads";

const maxBytes = 16_384;
const requestSchema = z.strictObject({
  workloads: workloadsSchema,
  options: z.strictObject({
    allowFullSwitch: z.boolean().optional(),
    requiredCapabilities: z.array(z.enum(optimizationCapabilities)).max(optimizationCapabilities.length).optional(),
  }).optional(),
});

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ error: "Expected application/json." }, 415);
  if (Number(request.headers.get("content-length")) > maxBytes) return json({ error: "Request is too large." }, 413);

  const reader = request.body?.getReader();
  if (!reader) return json({ error: "Expected a JSON request body." }, 400);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let value: unknown;
  try {
    let bytes = 0;
    let body = "";
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return json({ error: "Request is too large." }, 413);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    value = JSON.parse(body + decoder.decode());
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  } finally {
    reader.releaseLock();
  }

  const parsed = requestSchema.safeParse(value);
  if (!parsed.success) {
    return json({ error: "Invalid optimization input.", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) }, 422);
  }
  // Decimal.js serializes amounts and token totals to precision-preserving JSON strings.
  return json(optimizeWorkloads(parsed.data.workloads, parsed.data.options), 200);
}
