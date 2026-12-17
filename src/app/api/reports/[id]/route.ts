import { loadReport } from "@/lib/report-persistence";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await loadReport(id);
    if (result.kind === "invalid") return Response.json({ error: "Invalid report ID." }, { status: 400, headers });
    if (result.kind === "missing") return Response.json({ error: "Report not found." }, { status: 404, headers });
    return Response.json(result.report, { headers });
  } catch {
    return Response.json({ error: "Reports are temporarily unavailable." }, { status: 503, headers });
  }
}
