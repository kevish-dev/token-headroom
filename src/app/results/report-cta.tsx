"use client";

import { useState, type FormEvent } from "react";
import { reportIntent } from "@/lib/report-snapshot";
import { spendBands } from "@/lib/lead-input";

const copy = {
  consultation: { title: "Plan a Meterline consultation", body: "Ask about migrating high-volume workloads or committing capacity.", action: "Request a consultation", success: "Consultation request received." },
  email: { title: "Get a follow-up", body: "Leave an email if you’d like Meterline to follow up about these recommendations.", action: "Request follow-up", success: "Follow-up request received." },
  "price-alert": { title: "Get price-drop alerts", body: "Leave an email to request updates when model prices fall.", action: "Request price alerts", success: "Price alert request received." },
} as const;

export function ReportCta({ monthlySavings, reportId }: { monthlySavings: string; reportId?: string }) {
  const intent = reportIntent(monthlySavings);
  const content = copy[intent];
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sent, setSent] = useState(false);
  const [retry, setRetry] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || sent || !reportId) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/report-interest", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId, email: form.get("email"),
          company: form.get("company") || undefined,
          role: form.get("role") || undefined,
          spendBand: form.get("spendBand") || undefined,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!response.ok) {
        const message = response.status === 503
          ? "Email requests aren’t available right now."
          : response.status === 429 ? "Too many requests. Try again in a few minutes." : "Couldn’t submit. Please try again.";
        setFeedback(message);
        return;
      }
      if (response.status === 202) {
        setRetry(true);
        setFeedback("Request saved. Email delivery is pending. You can try sending the report again.");
        return;
      }
      setSent(true);
      setFeedback(content.success + " Your report link was sent by email.");
    } catch {
      setFeedback("Couldn’t submit. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="result-card" aria-labelledby="report-cta-heading">
      <h3 id="report-cta-heading">{content.title}</h3>
      <p>{content.body}</p>
      {!reportId && <p>Calculate a new report to request follow-up by email.</p>}
      {reportId && !sent && <form onSubmit={submit} className="mt-4">
        <label htmlFor="report-email" className="mb-1 block text-sm font-semibold">Email address</label>
        <input id="report-email" type="email" autoComplete="email" name="email" required maxLength={254} className="result-input w-full" />
        <details className="my-3">
          <summary className="cursor-pointer text-sm font-semibold">Add company details (optional)</summary>
          <div className="mt-2 grid gap-2">
            <label className="grid gap-1 text-sm">Company<input name="company" autoComplete="organization" maxLength={100} className="result-input w-full" /></label>
            <label className="grid gap-1 text-sm">Role<input name="role" autoComplete="organization-title" maxLength={100} className="result-input w-full" /></label>
            <label className="grid gap-1 text-sm">Monthly LLM spend
              <select name="spendBand" className="result-input w-full">
                <option value="">Choose a range</option>
                {Object.entries(spendBands).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
        </details>
        <button type="submit" className="button primary" disabled={pending}>{pending ? "Submitting…" : retry ? "Retry report email" : content.action}</button>
        <p>Your email and company details stay private. We’ll use them to send your quote and respond to this request.</p>
      </form>}
      <p className="result-feedback" role="status">{feedback}</p>
    </section>
  );
}
