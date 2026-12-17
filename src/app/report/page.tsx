import Link from "next/link";
import { SharedReport } from "./shared-report";

export const metadata = {
  title: "Shared cost estimate · TokenHeadroom",
  robots: { index: false, follow: false },
};

export default function ReportPage() {
  return (
    <main className="container py-10">
      <Link href="/" className="result-link">Back to worksheet</Link>
      <h1 className="mt-4 mb-6 text-4xl font-bold tracking-tight">Shared cost estimate</h1>
      <SharedReport />
    </main>
  );
}
