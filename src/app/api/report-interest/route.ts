import { z } from "zod";

const input = z.strictObject({
  email: z.email().trim().max(254),
  intent: z.enum(["consultation", "email", "price-alert"]),
});
const interval = 10 * 60_000;
const limit = 30;
let windowEnd = 0;
let submissions = 0;

const response = (status: number) => Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return response(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return response(415);
  const endpoint = process.env.REPORT_INTEREST_WEBHOOK_URL;
  if (!endpoint) return response(503);

  const maxBytes = 2048;
  if (Number(request.headers.get("content-length")) > maxBytes) return response(413);
  const reader = request.body?.getReader();
  if (!reader) return response(400);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const deadline = setTimeout(() => void reader.cancel().catch(() => {}), 5000);
  let inputBody: unknown;
  try {
    let body = "";
    let size = 0;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return response(413);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    inputBody = JSON.parse(body + decoder.decode());
  } catch {
    return response(400);
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
  }
  const parsed = input.safeParse(inputBody);
  if (!parsed.success) return response(422);

  const now = Date.now();
  if (now >= windowEnd) {
    windowEnd = now + interval;
    submissions = 0;
  }
  if (submissions >= limit) return response(429);
  submissions += 1;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password) return response(503);
    const token = process.env.REPORT_INTEREST_WEBHOOK_TOKEN;
    const delivered = await fetch(url, {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(parsed.data),
    });
    return response(delivered.ok ? 200 : 502);
  } catch {
    return response(502);
  }
}
