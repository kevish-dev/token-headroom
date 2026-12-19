import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { getDb } from "./db";
import { reserveIntake } from "./intake-limits";
import { allowLead } from "./lead-limits";

const databaseUrl = process.env.REPORT_TEST_DATABASE_URL;
const start = Date.UTC(2026, 11, 19, 23, 40);
const request = (ip: string) => new Request("https://tokenheadroom.example", {
  headers: { "X-Vercel-Forwarded-For": ip, "X-Real-IP": "192.0.2.1" },
});

beforeAll(() => {
  if (!databaseUrl) return;
  const url = new URL(databaseUrl);
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/report_test") {
    throw new Error("Use a disposable local report_test PostgreSQL database.");
  }
});

beforeEach(async () => {
  if (!databaseUrl) return;
  vi.stubEnv("DATABASE_URL", databaseUrl);
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("INTAKE_DAILY_BUDGET_USD", "0.0011");
  await getDb().requestQuota.deleteMany();
  vi.useFakeTimers({ toFake: ["Date"], now: start });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  if (!databaseUrl) return;
  vi.stubEnv("DATABASE_URL", databaseUrl);
  try {
    await getDb().requestQuota.deleteMany();
  } finally {
    await getDb().$disconnect();
    vi.unstubAllEnvs();
  }
});

it.skipIf(!databaseUrl)("reserves the shared Groq budget atomically and resets it at UTC midnight", async () => {
  const attempts = await Promise.all([reserveIntake("one", 1_000), reserveIntake("two", 1_000)]);
  const allowed = attempts.filter(Boolean);
  expect(allowed).toHaveLength(1);
  await allowed[0]?.();
  expect(await reserveIntake("three", 1_000)).toBeNull();
  vi.setSystemTime(Date.UTC(2026, 11, 20));
  const nextDay = await reserveIntake("three", 1_000);
  expect(nextDay).toBeTypeOf("function");
  await nextDay?.();
});

it.skipIf(!databaseUrl)("recovers a stale lease without letting an old invocation release its successor", async () => {
  vi.stubEnv("INTAKE_DAILY_BUDGET_USD", "0.25");
  const original = await reserveIntake("one", 1_000);
  expect(original).toBeTypeOf("function");
  expect(await reserveIntake("two", 1_000)).toBeNull();
  vi.setSystemTime(start + 46_000);
  const successor = await reserveIntake("two", 1_000);
  expect(successor).toBeTypeOf("function");
  await original?.();
  expect(await reserveIntake("three", 1_000)).toBeNull();
  await successor?.();
  expect(await reserveIntake("three", 1_000)).toBeTypeOf("function");
});

it.skipIf(!databaseUrl)("enforces shared per-client and global lead limits and resets the window", async () => {
  const client = request("198.51.100.1");
  const sameClient = await Promise.all(Array.from({ length: 6 }, () => allowLead(client)));
  expect(sameClient.filter(Boolean)).toHaveLength(5);
  for (let i = 2; i <= 26; i++) expect(await allowLead(request(`198.51.100.${i}`))).toBe(true);
  expect(await allowLead(request("198.51.100.27"))).toBe(false);
  vi.setSystemTime(start + 600_000);
  expect(await allowLead(client)).toBe(true);
});
