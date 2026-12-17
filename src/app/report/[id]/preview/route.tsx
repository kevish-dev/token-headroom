import { ImageResponse } from "next/og";
import { loadReport } from "@/lib/report-persistence";
import { money, percentage } from "../../../results/format";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const result = await loadReport((await params).id);
    if (result.kind !== "found") return new Response("Report not found.", {
      status: result.kind === "invalid" ? 400 : 404, headers: { "Cache-Control": "no-store" },
    });
    const report = result.report;
    const increase = Number(report.savingsPercent) < 0;
    return new ImageResponse(
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, color: "#f1f7ee", background: "#1b3528" }}>
        <div style={{ display: "flex", fontSize: 31, fontWeight: 700 }}>TokenHeadroom</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", fontSize: 30 }}>Estimated annual savings</div>
          <div style={{ display: "flex", fontSize: 82, color: "#dcf1a9", fontWeight: 700 }}>{money(report.annualSavings)}</div>
          <div style={{ display: "flex", fontSize: 36, marginTop: 14, fontWeight: 600 }}>
            {percentage(increase ? report.savingsPercent.slice(1) : report.savingsPercent)} monthly cost {increase ? "increase" : "reduction"}
          </div>
        </div>
        <div style={{ display: "flex", color: "#cbddcc", fontSize: 24 }}>Optimizer estimate in USD · Standard text API rates</div>
      </div>,
      { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600" } },
    );
  } catch {
    return new Response("Report preview unavailable.", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
