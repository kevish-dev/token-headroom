"use client";

import Link from "next/link";

export default function ReportError({ reset }: { reset: () => void }) {
  return (
    <main className="container py-10">
      <h1 className="mb-3 text-3xl font-bold">Couldn’t load this report</h1>
      <p role="alert" className="mb-4">Saved reports are temporarily unavailable. Try again in a moment.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="button primary" onClick={reset}>Try again</button>
        <Link href="/" className="result-link">Back to worksheet</Link>
      </div>
    </main>
  );
}
