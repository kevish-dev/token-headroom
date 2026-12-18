import { getDb } from "./db";
import { sendReportEmail } from "./report-mail";
import { loadReport } from "./report-persistence";
import { reportIntent } from "./report-snapshot";
import type { leadInput } from "./lead-input";
import type { z } from "zod";

export async function saveLead(input: z.output<typeof leadInput>) {
  const report = await loadReport(input.reportId);
  if (report.kind !== "found") return "missing";

  const lead = getDb().lead;
  const key = { reportId: input.reportId, email: input.email };
  await lead.createMany({
    data: { ...input, intent: reportIntent(report.report.monthlySavings) },
    skipDuplicates: true,
  });
  const row = await lead.findUniqueOrThrow({
    where: { reportId_email: key },
    select: { id: true, emailedAt: true },
  });
  if (row.emailedAt) return "sent";

  // One request owns each send attempt. A later retry can recover an abandoned claim.
  const now = new Date();
  const claim = await lead.updateMany({
    where: {
      id: row.id, emailedAt: null,
      OR: [{ mailClaimedAt: null }, { mailClaimedAt: { lt: new Date(now.getTime() - 60_000) } }],
    },
    data: { mailClaimedAt: now },
  });
  if (!claim.count) return "pending";

  try {
    await sendReportEmail(input.email, input.reportId);
  } catch {
    await lead.updateMany({ where: { id: row.id, mailClaimedAt: now }, data: { mailClaimedAt: null } });
    return "pending";
  }
  await lead.updateMany({
    where: { id: row.id, mailClaimedAt: now }, data: { emailedAt: new Date(), mailClaimedAt: null },
  });
  return "sent";
}
