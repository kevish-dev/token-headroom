import { beforeEach, expect, it, vi } from "vitest";
import { optimizeWorkloads } from "@/lib/optimizer";
import { POST } from "./route";
import { GET } from "../reports/[id]/route";

const db = vi.hoisted(() => ({
  create: vi.fn(),
  findUnique: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getDb: () => ({ report: db }) }));

const savedId = "9b5e2c6f-7b4d-4f5e-8a6b-9d2e6f5b5cc1";
const createdAt = new Date("2026-12-17T00:00:00.000Z");
let saved: object | undefined;

beforeEach(() => {
  saved = undefined;
  vi.resetAllMocks();
  db.create.mockImplementation(async ({ data }) => {
    saved = { ...data, id: savedId, createdAt };
    return saved;
  });
  db.findUnique.mockImplementation(async ({ where }) => where.id === savedId ? saved : null);
});

const row = {
  id: "00000000-0000-4000-8000-000000000001",
  provider: "OpenAI", modelId: "gpt-6-luna", task: "chat", quality: "cheapest",
  monthlyRequests: 1, inputTokens: 1.2, outputTokens: 0, repeatedPrefix: 0, batchableShare: 0,
};

function request(body: string, type = "application/json") {
  return new Request("http://localhost/api/optimize", {
    method: "POST", body, headers: { "Content-Type": type },
  });
}

it("returns exact decimal strings and per-strategy totals", async () => {
  const res = await POST(request(JSON.stringify({ workloads: [row], options: { allowFullSwitch: false } })));
  expect(res.status).toBe(201);
  expect(res.headers.get("Location")).toBe("/report/" + savedId);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toMatchObject({
    reportIdentity: { id: savedId, createdAt: createdAt.toISOString(), registryVersion: expect.stringMatching(/^sha256:[a-f0-9]{64}$/) },
    monthlyUsd: "1.2e-7", optimizedUsd: "1.2e-7",
    monthlySavings: "0", strategySavings: { committed: "2.4e-8" },
    withCommittedCapacity: { optimizedUsd: "9.6e-8", savingsPercent: "20" },
  });
});

it("round-trips the complete engine result without private fields", async () => {
  const response = await POST(request(JSON.stringify({ workloads: [row] })));
  const { reportIdentity, ...persisted } = await response.json();
  expect(persisted).toEqual(JSON.parse(JSON.stringify(optimizeWorkloads([row as Parameters<typeof optimizeWorkloads>[0][number]]))));
  expect(db.create).toHaveBeenCalledOnce();
  expect(db.create.mock.calls[0][0].data.snapshot).toEqual({ version: 1, result: persisted });
  const lookup = await GET(new Request("http://localhost"), { params: Promise.resolve({ id: savedId }) });
  expect(lookup.status).toBe(200);
  expect(await lookup.json()).toEqual({ reportIdentity, ...persisted });
  for (const field of ["email", "company", "description", "rawAiInput"]) {
    expect((await POST(request(JSON.stringify({ workloads: [{ ...row, [field]: "private" }] })))).status).toBe(422);
  }
  expect(db.create).toHaveBeenCalledOnce();
});

it("distinguishes invalid, missing, and unavailable reports", async () => {
  const read = (id: string) => GET(new Request("http://localhost"), { params: Promise.resolve({ id }) });
  expect((await read("not-a-uuid")).status).toBe(400);
  expect(db.findUnique).not.toHaveBeenCalled();
  expect((await read(savedId)).status).toBe(404);
  db.findUnique.mockRejectedValueOnce(new Error("private database details"));
  expect((await read(savedId)).status).toBe(503);
  db.create.mockRejectedValueOnce(new Error("private database details"));
  const response = await POST(request(JSON.stringify({ workloads: [row] })));
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private database details");
});

it("distinguishes bad JSON, bad values, unsupported content and oversized bodies", async () => {
  expect((await POST(request("{"))).status).toBe(400);
  expect((await POST(request(JSON.stringify({ workloads: [row, row] })))).status).toBe(422);
  expect((await POST(request(JSON.stringify({ workloads: [{ ...row, inputTokens: "1" }] })))).status).toBe(422);
  expect((await POST(request("{}", "text/plain"))).status).toBe(415);
  expect((await POST(request(" ".repeat(16_385)))).status).toBe(413);
});
