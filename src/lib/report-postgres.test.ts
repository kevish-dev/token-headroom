import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { getDb } from "./db";
import { POST } from "../app/api/optimize/route";
import { GET } from "../app/api/reports/[id]/route";
import { GET as preview } from "../app/report/[id]/preview/route";
import { POST as submitLead } from "../app/api/report-interest/route";
import { startSmtpCapture } from "./test-smtp";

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

  const smtp = await startSmtpCapture();
  try {
    vi.stubEnv("SMTP_HOST", "");
    const email = "fixture@example.test";
    const submit = () => submitLead(new Request("http://localhost/api/report-interest", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId: id, email, company: "Example Studio", role: "Engineer", spendBand: "100-999" }),
    }));
    expect((await submit()).status).toBe(202);
    expect((await getDb().lead.findFirstOrThrow({ where: { reportId: id } })).emailedAt).toBeNull();
    vi.stubEnv("SMTP_HOST", "127.0.0.1");
    vi.stubEnv("SMTP_PORT", String(smtp.port));
    vi.stubEnv("SMTP_FROM", "tokenheadroom@example.test");
    vi.stubEnv("SMTP_USER", "");
    vi.stubEnv("SMTP_PASSWORD", "");
    vi.stubEnv("APP_ORIGIN", "https://tokenheadroom.example");
    expect((await submit()).status).toBe(200);
    expect((await submit()).status).toBe(200);
    expect(smtp.messages).toHaveLength(1);
    expect(smtp.messages[0].replaceAll("=\r\n", "")).toContain("https://tokenheadroom.example/report/" + id);
    expect(await getDb().lead.findMany({ where: { reportId: id } })).toMatchObject([
      { email, company: "Example Studio", emailedAt: expect.any(Date) },
    ]);
    const publicBody = await (await GET(requester, context)).text();
    expect(publicBody).not.toContain(email);
    expect(publicBody).not.toContain("Example Studio");
  } finally {
    await smtp.close();
  }
});
