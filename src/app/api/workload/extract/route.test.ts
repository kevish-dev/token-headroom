import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reserveIntake } from "@/lib/intake-limits";
import { intakeInputLimit } from "@/lib/intake";
import { POST } from "./route";

vi.mock("@/lib/intake-limits", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/intake-limits")>(),
  reserveIntake: vi.fn(),
}));

const description = "We have 40k support requests a month.";
const headers = { "Content-Type": "application/json", "X-Real-IP": "192.0.2.1" };
const release = vi.fn();
const upstream = vi.fn<typeof fetch>();
const payload = {
  workloads: [{
    provider: null, modelId: null, monthlyRequests: 40_000, inputTokens: null, outputTokens: null,
    task: "chat", quality: null, repeatedPrefix: null, batchableShare: null, inferredFields: ["task"],
  }],
};

function request(body = JSON.stringify({ description }), options: Record<string, string> = {}) {
  return new Request("http://localhost/api/workload/extract", {
    method: "POST", headers: { ...headers, ...options }, body,
  });
}

function reply(content: string, finish = "stop") {
  return Response.json({ choices: [{ message: { content }, finish_reason: finish }] });
}

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "dummy-key");
  vi.stubEnv("INTAKE_ENABLED", "true");
  vi.stubEnv("INTAKE_TRUST_PROXY", "false");
  vi.stubGlobal("fetch", upstream);
  vi.mocked(reserveIntake).mockResolvedValue(release);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe("POST /api/workload/extract", () => {
  it("uses only Groq, closes all schema objects and returns just the validated JSON", async () => {
    upstream.mockResolvedValue(reply(JSON.stringify(payload)));
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(payload);
    expect(upstream).toHaveBeenCalledTimes(1);
    const [url, options] = upstream.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(options?.headers).toMatchObject({ Authorization: "Bearer dummy-key" });
    const raw = String(options?.body);
    expect(reserveIntake).toHaveBeenCalledWith("local", Buffer.byteLength(raw));
    const body = JSON.parse(raw);
    expect(body.model).toBe("openai/gpt-oss-20b");
    expect(body.messages[1]).toEqual({ role: "user", content: description });
    expect(body.max_completion_tokens).toBe(2_048);
    expect(body.response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true } });
    const schema = body.response_format.json_schema.schema;
    for (const object of [schema, schema.properties.workloads.items]) {
      expect(object.additionalProperties).toBe(false);
      expect(object.required.sort()).toEqual(Object.keys(object.properties).sort());
    }
    expect(release).toHaveBeenCalledOnce();
  });

  it.each([
    ["invalid JSON", "not json", {}, 400],
    ["extra parameters", JSON.stringify({ description, model: "another" }), {}, 400],
    ["blank text", JSON.stringify({ description: "  " }), {}, 400],
    ["too much text", JSON.stringify({ description: "a".repeat(intakeInputLimit + 1) }), {}, 400],
    ["oversized body without length", " ".repeat(8_193) + JSON.stringify({ description }), {}, 400],
    ["excess content length", "{}", { "Content-Length": "9000" }, 413],
    ["non JSON", "{}", { "Content-Type": "text/plain" }, 415],
    ["cross site", "{}", { "Sec-Fetch-Site": "cross-site" }, 403],
  ] as const)("rejects %s before reserving any spend", async (_, raw, options, status) => {
    expect((await POST(request(raw, options))).status).toBe(status);
    expect(reserveIntake).not.toHaveBeenCalled();
    expect(upstream).not.toHaveBeenCalled();
  });

  it("keeps the manual path available without a key or with AI disabled", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await POST(request())).status).toBe(503);
    vi.stubEnv("GROQ_API_KEY", "dummy");
    vi.stubEnv("INTAKE_ENABLED", "false");
    expect((await POST(request())).status).toBe(503);
    expect(reserveIntake).not.toHaveBeenCalled();
    expect(upstream).not.toHaveBeenCalled();
  });

  it("honors the trusted proxy setting and never calls Groq when throttled", async () => {
    vi.stubEnv("INTAKE_TRUST_PROXY", "true");
    vi.mocked(reserveIntake).mockResolvedValue(null);
    expect((await POST(request())).status).toBe(429);
    expect(reserveIntake).toHaveBeenCalledWith("192.0.2.1", expect.any(Number));
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid output", () => reply("not json"), 502],
    ["truncation", () => reply(JSON.stringify(payload), "length"), 502],
    ["empty output", () => reply('{"workloads":[]}'), 422],
    ["upstream error", () => new Response("private error detail", { status: 401 }), 503],
  ] as const)("fails safely on %s", async (_, response, status) => {
    upstream.mockResolvedValue(response());
    const result = await POST(request());
    expect(result.status).toBe(status);
    const body = await result.text();
    expect(body).toContain("manually");
    expect(body).not.toContain("private error detail");
    expect(release).toHaveBeenCalledOnce();
  });

  it("aborts slow extraction and frees the reservation", async () => {
    const timer = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    upstream.mockImplementation(async (_, init) => {
      init?.signal?.throwIfAborted();
      throw new Error("Unexpected active signal");
    });
    expect((await POST(request())).status).toBe(504);
    expect(timer).toHaveBeenCalledWith(20_000);
    expect(release).toHaveBeenCalledOnce();
  });
});

it("uses Vercel's client IP and keeps manual entry available if shared quota storage fails", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.mocked(reserveIntake).mockRejectedValueOnce(new Error("database unavailable"));
  const response = await POST(request(undefined, { "X-Vercel-Forwarded-For": "2001:db8::1" }));
  expect(response.status).toBe(503);
  expect(await response.text()).toContain("manually");
  expect(reserveIntake).toHaveBeenCalledWith("2001:db8::1", expect.any(Number));
  expect(upstream).not.toHaveBeenCalled();
});
