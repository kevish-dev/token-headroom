import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "./db";

const tenMinutes = 600_000;
const utcDay = 86_400_000;
// Expires if the function terminates before it can release the lease.
const leaseDuration = 45_000;
const nonnegative = z.int().nonnegative();
const windowSchema = z.strictObject({
  window: nonnegative,
  clients: z.record(z.string().regex(/^[0-9a-f]{64}$/), z.int().min(1).max(5)),
  total: nonnegative,
});
const intakeQuotaSchema = z.strictObject({
  day: nonnegative,
  requests: nonnegative,
  reservedMicroUsd: nonnegative,
  recent: windowSchema,
  lease: z.strictObject({ token: z.uuid(), expiresAt: nonnegative }).nullable(),
});

function emptyWindow(now: number): z.infer<typeof windowSchema> {
  return { window: Math.floor(now / tenMinutes), clients: {}, total: 0 };
}

function admitClient(
  previous: z.infer<typeof windowSchema> | undefined,
  client: string,
  now: number,
  limit: number,
) {
  const current = emptyWindow(now);
  if (previous && previous.window > current.window) return null;
  const state = previous?.window === current.window ? previous : current;
  const key = createHash("sha256").update(client).digest("hex");
  const count = state.clients[key] ?? 0;
  if (count >= 5 || state.total >= limit) return null;
  return { ...state, total: state.total + 1, clients: { ...state.clients, [key]: count + 1 } };
}

async function withQuota(
  scope: "intake" | "lead",
  update: (state: unknown, now: number) => Prisma.InputJsonObject | null,
) {
  return getDb().$transaction(async (tx) => {
    await tx.$executeRaw`
      INSERT INTO token_headroom."RequestQuota" ("scope", "state")
      VALUES (${scope}, 'null'::jsonb)
      ON CONFLICT ("scope") DO NOTHING
    `;
    // The lock and update use the same transaction and pooled connection.
    const [row] = await tx.$queryRaw<{ state: unknown }[]>`
      SELECT "state" FROM token_headroom."RequestQuota" WHERE "scope" = ${scope} FOR UPDATE
    `;
    const next = update(row.state, Date.now());
    if (!next) return false;
    await tx.requestQuota.update({ where: { scope }, data: { state: next } });
    return true;
  });
}

export function allowSharedLead(client: string) {
  return withQuota("lead", (state, now) =>
    admitClient(state === null ? undefined : windowSchema.parse(state), client, now, 30),
  );
}

export async function reserveSharedIntake(client: string, amount: number, budget: number) {
  const token = randomUUID();
  const allowed = await withQuota("intake", (state, now) => {
    const previous = state === null ? undefined : intakeQuotaSchema.parse(state);
    const day = Math.floor(now / utcDay);
    if (previous && (previous.day > day || (previous.lease && previous.lease.expiresAt > now))) return null;
    const requests = previous?.day === day ? previous.requests : 0;
    const reservedMicroUsd = previous?.day === day ? previous.reservedMicroUsd : 0;
    if (requests >= 120 || reservedMicroUsd + amount > budget) return null;
    const recent = admitClient(previous?.recent, client, now, 120);
    if (!recent) return null;
    return {
      day, requests: requests + 1, reservedMicroUsd: reservedMicroUsd + amount, recent,
      lease: { token, expiresAt: now + leaseDuration },
    };
  });
  if (!allowed) return null;

  return async () => {
    // A delayed release can only clear the lease it acquired. Spend stays reserved.
    await getDb().$executeRaw`
      UPDATE token_headroom."RequestQuota"
      SET "state" = jsonb_set("state", '{lease}', 'null'::jsonb)
      WHERE "scope" = 'intake' AND "state" #>> '{lease,token}' = ${token}
    `;
  };
}
