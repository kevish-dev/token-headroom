import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { publicOrigin, reportPath } from "@/lib/report-links";
import { loadReport } from "@/lib/report-persistence";
import { dashboardReportSchema } from "@/lib/report-snapshot";
import { ResultsDashboard } from "../../results/dashboard";
import { money, percentage, pricingDate } from "../../results/format";

type Props = { params: Promise<{ id: string }> };
const read = cache(loadReport);
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fallback: Metadata = {
    title: "Cost estimate | TokenHeadroom", robots: { index: false, follow: false }, referrer: "no-referrer",
  };
  try {
    const result = await read((await params).id);
    if (result.kind !== "found") return fallback;
    const { report } = result;
    const url = new URL(reportPath(report.reportIdentity), publicOrigin()).href;
    const image = url + "/preview";
    const title = "LLM cost estimate | TokenHeadroom";
    const description = Number(report.savingsPercent) < 0
      ? `${money(report.annualSavings.slice(1))} in estimated additional annual spend.`
      : `${money(report.annualSavings)} estimated annual savings and a ${percentage(report.savingsPercent)} monthly cost reduction.`;
    return {
      ...fallback, title, description,
      alternates: { canonical: url },
      openGraph: { type: "website", url, title, description, siteName: "TokenHeadroom",
        images: [{ url: image, width: 1200, height: 630, alt: description }] },
      twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: description }] },
    };
  } catch {
    return fallback;
  }
}

export default async function ReportPage({ params }: Props) {
  const result = await read((await params).id);
  if (result.kind !== "found") notFound();
  const { report } = result;
  const createdAt = report.reportIdentity.createdAt;
  return (
    <main className="container py-10">
      <Link href="/" className="result-link">Back to worksheet</Link>
      <h1 className="mt-4 mb-2 text-4xl font-bold tracking-tight">Shared cost estimate</h1>
      <p className="mb-6 text-sm text-[var(--muted)]">Saved <time dateTime={createdAt}>{pricingDate.format(new Date(createdAt))}</time></p>
      <ResultsDashboard report={dashboardReportSchema.parse(report)} />
    </main>
  );
}
