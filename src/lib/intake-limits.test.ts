import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createIntakeLimiter } from "./intake-limits";

const start = Date.UTC(2026, 11, 16, 23, 40);
let directory: string;
let path: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "intake-limits-"));
  path = join(directory, "intake-budget.json");
  vi.useFakeTimers({ toFake: ["Date"], now: start });
  vi.stubEnv("INTAKE_DAILY_BUDGET_USD", undefined);
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true });
});

describe("Groq intake reservations", () => {
  it("blocks concurrent calls during the disk write and the upstream call", async () => {
    const reserve = createIntakeLimiter(directory);
    const first = reserve("a", 1_000);
    expect(await reserve("b", 1_000)).toBeNull();
    const release = await first;
    expect(release).toBeTypeOf("function");
    expect(await reserve("b", 1_000)).toBeNull();
    release?.();
    expect(await reserve("b", 1_000)).toBeTypeOf("function");
    release?.();
    expect(await reserve("a", 1_000)).toBeNull();
  });

  it("allows five attempts per client per ten-minute window", async () => {
    const reserve = createIntakeLimiter(directory);
    for (let i = 0; i < 5; i++) (await reserve("a", 1_000))?.();
    expect(await reserve("a", 1_000)).toBeNull();
    const other = await reserve("b", 1_000);
    expect(other).toBeTypeOf("function");
    other?.();
    vi.setSystemTime(start + 600_000);
    expect(await reserve("a", 1_000)).toBeTypeOf("function");
  });

  it("charges the uncached input bound and full output cap before calling Groq, even across restarts", async () => {
    vi.stubEnv("INTAKE_DAILY_BUDGET_USD", "0.0011");
    const reserve = createIntakeLimiter(directory);
    expect(await reserve("client-a", 2_000)).toBeNull();
    const release = await reserve("client-a", 1_000);
    expect(release).toBeTypeOf("function");
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({
      day: Math.floor(start / 86_400_000), requests: 1, reservedMicroUsd: 1_082,
    });
    release?.();
    const restart = createIntakeLimiter(directory);
    expect(await restart("client-b", 1_000)).toBeNull();
    vi.setSystemTime(Date.UTC(2026, 11, 17));
    expect(await restart("client-b", 1_000)).toBeTypeOf("function");
  });

  it("stops at 120 global attempts per UTC day even with budget left", async () => {
    await writeFile(path, JSON.stringify({
      day: Math.floor(start / 86_400_000), requests: 119, reservedMicroUsd: 120_000,
    }));
    const reserve = createIntakeLimiter(directory);
    const release = await reserve("a", 1_000);
    expect(release).toBeTypeOf("function");
    release?.();
    expect(await reserve("b", 1_000)).toBeNull();
  });

  it.each(["0", "NaN", "Infinity", "-1", "5.01", "0x01", ""])("fails closed for budget %j", async (value) => {
    vi.stubEnv("INTAKE_DAILY_BUDGET_USD", value);
    expect(await createIntakeLimiter(directory)("a", 1_000)).toBeNull();
  });

  it("blocks extraction when the ledger is corrupt without resetting it", async () => {
    await writeFile(path, "invalid");
    expect(await createIntakeLimiter(directory)("a", 1_000)).toBeNull();
    expect(await readFile(path, "utf8")).toBe("invalid");
  });
});
