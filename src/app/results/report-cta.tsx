"use client";

import { useState, type FormEvent } from "react";
import { reportIntent } from "@/lib/report-snapshot";

const copy = {
  consultation: { title: "Plan a Meterline consultation", body: "Ask about migrating high-volume workloads or committing capacity.", action: "Request a consultation", success: "Consultation request received." },
  email: { title: "Get a follow-up", body: "Leave an email if you’d like Meterline to follow up about these recommendations.", action: "Request follow-up", success: "Follow-up request received." },
  "price-alert": { title: "Get price-drop alerts", body: "Leave an email to request updates when model prices fall.", action: "Request price alerts", success: "Price alert request received." },
} as const;

export function ReportCta({ monthlySavings }: { monthlySavings: string }) {
  const intent = reportIntent(monthlySavings);
  const content = copy[intent];
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || sent) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/report-interest", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), intent }),
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) {
        const message = response.status === 503
          ? "Email requests aren’t available right now."
          : response.status === 429 ? "Too many requests. Try again in a few minutes." : "Couldn’t submit. Please try again.";
        setFeedback(message);
        return;
      }
      setSent(true);
      setFeedback(content.success);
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
      {!sent && <form onSubmit={submit} className="mt-4">
        <label htmlFor="report-email" className="mb-1 block text-sm font-semibold">Email address</label>
        <div className="flex flex-wrap gap-2">
          <input id="report-email" type="email" autoComplete="email" name="email" required maxLength={254} className="result-input flex-1" />
          <button type="submit" className="button primary" disabled={pending}>{pending ? "Submitting…" : content.action}</button>
        </div>
      </form>}
      <p className="result-feedback" role="status">{feedback}</p>
    </section>
  );
}
