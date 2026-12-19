import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { findModel } from "./catalog";
import { reserveSharedIntake } from "./shared-limits";

export const intakeModelId = "groq-gpt-oss-20b";
export const maxCompletionTokens = 2_048;
const tenMinutes = 10 * 60 * 1_000;
const ledgerSchema = z.strictObject({
  day: z.int().nonnegative(),
  requests: z.int().nonnegative(),
  reservedMicroUsd: z.int().nonnegative(),
});

function dailyBudgetMicroUsd() {
  const setting = process.env.INTAKE_DAILY_BUDGET_USD?.trim() ?? "0.25";
  const usd = Number(setting);
  if (!/^(?:\d+|\d*\.\d+)$/.test(setting) || usd > 5) return 0;
  return Math.floor(usd * 1_000_000);
}

function reservationAmount(promptBytes: number) {
  const rates = findModel(intakeModelId)?.rates;
  if (!rates || !Number.isSafeInteger(promptBytes) || promptBytes <= 0) return null;

  // One token per UTF-8 byte of the serialized payload, plus chat template
  // overhead. Reserve all completion tokens, even on errors or timeouts.
  return Math.ceil(
    (promptBytes + 1_024) * rates.inputUsdPerMillion + maxCompletionTokens * rates.outputUsdPerMillion,
  );
}

async function charge(directory: string, day: number, promptBytes: number) {
  const amount = reservationAmount(promptBytes);
  const budget = dailyBudgetMicroUsd();
  if (amount === null || amount > budget) return false;

  const path = join(directory, "intake-budget.json");
  let ledger = { day, requests: 0, reservedMicroUsd: 0 };
  try {
    const previous = ledgerSchema.parse(JSON.parse(await readFile(path, "utf8")));
    if (previous.day > day) return false;
    if (previous.day === day) ledger = previous;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  if (ledger.requests >= 120 || ledger.reservedMicroUsd + amount > budget) return false;
  ledger.requests++;
  ledger.reservedMicroUsd += amount;
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(path + ".tmp", JSON.stringify(ledger), { mode: 0o600, flush: true });
  await rename(path + ".tmp", path);
  return true;
}

// One Next.js process owns the slot and client windows. Only the UTC daily
// totals persist across restarts. Never send a request before the write succeeds.
export function createIntakeLimiter(directory: string) {
  const clients = new Map<string, number>();
  let clientWindow = -1;
  let active: (() => void) | undefined;

  return async (client: string, promptBytes: number) => {
    if (active) return null;
    const now = Date.now();
    const window = Math.floor(now / tenMinutes);
    if (window !== clientWindow) {
      clientWindow = window;
      clients.clear();
    }
    const count = clients.get(client) ?? 0;
    if (count >= 5) return null;

    const release = () => {
      if (active === release) active = undefined;
    };
    active = release;
    const day = Math.floor(now / 86_400_000);
    const allowed = await charge(directory, day, promptBytes).catch(() => false);
    if (!allowed) {
      release();
      return null;
    }
    clients.set(client, count + 1);
    return release;
  };
}

const runtime = globalThis as typeof globalThis & {
  reserveGroqIntake?: ReturnType<typeof createIntakeLimiter>;
};
type ReleaseIntake = () => void | Promise<void>;

export async function reserveIntake(client: string, promptBytes: number): Promise<ReleaseIntake | null> {
  if (process.env.VERCEL !== "1") {
    const reserveLocal = runtime.reserveGroqIntake ??= createIntakeLimiter(".data");
    return reserveLocal(client, promptBytes);
  }
  const amount = reservationAmount(promptBytes);
  const budget = dailyBudgetMicroUsd();
  return amount === null || amount > budget ? null : reserveSharedIntake(client, amount, budget);
}
