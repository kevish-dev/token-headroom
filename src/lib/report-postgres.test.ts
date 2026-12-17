import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { getDb } from "./db";
import { POST } from "../app/api/optimize/route";
import { GET } from "../app/api/reports/[id]/route";
import { GET as preview } from "../app/report/[id]/preview/route";

const databaseUrl = process.env.REPORT_TEST_DATABASE_URL;
let reportId: string | undefined;
const requester = new Request("http://localhost");

beforeAll(() => {
  if (!databaseUrl) return;
  const url = new URL(databaseUrl);
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/report_test") {
    throw new Error("Use a disposable local report_test PostgreSQL database.");
  }
  vi.stubEnv("DATABASE_URL", databaseUrl);
});

afterAll(async () => {
  try {
    if (reportId) {
      await getDb().report.delete({ where: { id: reportId } });
      await getDb().$disconnect();
    }
  } finally {
    vi.unstubAllEnvs();
  }
});

it.skipIf(!databaseUrl)("persists and reads an immutable snapshot and generates a PNG preview", async () => {
  const response = await POST(new Request("http://localhost/api/optimize", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workloads: [{
      id: "00000000-0000-4000-8000-000000000001",
      provider: "OpenAI", modelId: "gpt-6.2-sol", task: "chat", quality: "adequate",
      monthlyRequests: 40000, inputTokens: 1500, outputTokens: 500, repeatedPrefix: 0, batchableShare: 0,
    }] }),
  }));
  expect(response.status).toBe(201);
  const created = await response.json();
  const id: string = created.reportIdentity.id;
  reportId = id;

  const context = { params: Promise.resolve({ id }) };
  const retrieved = await GET(requester, context);
  expect(retrieved.status).toBe(200);
  expect(await retrieved.json()).toEqual(created);
  await expect(getDb().report.update({
    where: { id }, data: { registryVersion: "changed" },
  })).rejects.toThrow(/Report snapshots cannot be updated/);
  expect(await (await GET(requester, context)).json()).toEqual(created);

  const image = await preview(requester, context);
  expect(image.status).toBe(200);
  expect(image.headers.get("Content-Type")).toBe("image/png");
  const bytes = new Uint8Array(await image.arrayBuffer());
  expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
});
