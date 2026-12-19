import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    await db.report.findFirst({ select: { id: true } });
    if (process.env.VERCEL === "1") {
      await Promise.all([
        db.lead.findFirst({ select: { id: true } }),
        db.requestQuota.findFirst({ select: { scope: true } }),
      ]);
    }
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
