import { leadInput } from "@/lib/lead-input";
import { allowLead } from "@/lib/lead-limits";
import { saveLead } from "@/lib/save-lead";

export const runtime = "nodejs";
export const maxDuration = 40;
const maxBytes = 2048;

function response(status: number, result?: "sent" | "pending") {
  const headers = { "Cache-Control": "no-store", ...(status === 429 && { "Retry-After": "600" }) };
  return Response.json({ ok: status === 200 || status === 202, delivery: result }, { status, headers });
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return response(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return response(415);
  if (Number(request.headers.get("content-length")) > maxBytes) return response(413);

  const reader = request.body?.getReader();
  if (!reader) return response(400);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let expired = false;
  const deadline = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => {});
  }, 5000);
  let body: unknown;
  try {
    let json = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return response(413);
      }
      json += decoder.decode(value, { stream: true });
    }
    if (expired) return response(408);
    body = JSON.parse(json + decoder.decode());
  } catch {
    return response(400);
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
  }

  const parsed = leadInput.safeParse(body);
  if (!parsed.success) return response(422);
  try {
    if (!(await allowLead(request))) return response(429);
    const result = await saveLead(parsed.data);
    if (result === "missing") return response(404);
    return response(result === "sent" ? 200 : 202, result);
  } catch {
    return response(503);
  }
}
