"use client";

import { useState } from "react";
import { intakeInputLimit, intakeResultSchema, type IntakeResult } from "@/lib/intake";

export function PlainEnglishIntake({ availableRows, onApply }: {
  availableRows: number;
  onApply: (result: IntakeResult) => void;
}) {
  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<IntakeResult | null>(null);
  const [message, setMessage] = useState("");

  async function extract() {
    if (!description.trim() || extracting) return;
    setExtracting(true);
    setExtracted(null);
    setMessage("");

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ description }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const serverMessage = payload && typeof payload === "object" && "message" in payload ? payload.message : null;
        if (typeof serverMessage === "string") {
          setMessage(serverMessage);
          return;
        }
      }
      const result = intakeResultSchema.safeParse(payload);
      if (!response.ok || !result.success) throw new Error("Invalid extraction response");
      setExtracted(result.data);
      setMessage(`${result.data.workloads.length} workload${result.data.workloads.length === 1 ? "" : "s"} extracted. Add the fields below to review them.`);
    } catch {
      setMessage("Plain-English intake did not finish. Enter your workload in the form below.");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <section className="intake" aria-labelledby="intake-heading">
      <h2 id="intake-heading">Describe your workload</h2>
      <label className="intake-label" htmlFor="intake-description">Include your model, request volume, and any token estimates you have.</label>
      <textarea id="intake-description" rows={3} maxLength={intakeInputLimit} value={description}
        disabled={extracting} placeholder="Our support bot uses GPT-6.2 Sol for 40,000 chats a month, about 1,500 input and 500 output tokens each."
        onChange={(event) => { setDescription(event.target.value); setExtracted(null); setMessage(""); }} />
      <div className="intake-actions">
        <button className="button secondary" type="button" disabled={extracting || !description.trim() || availableRows === 0}
          onClick={extract}>{extracting ? "Extracting…" : "Extract workloads"}</button>
        {extracted && (
          <button className="button primary" type="button" disabled={extracted.workloads.length > availableRows}
            onClick={() => {
              onApply(extracted);
              setExtracted(null);
              setMessage("Review the fields below. Check the inferred values and fill in anything missing before calculating.");
            }}>Add to form</button>
        )}
      </div>
      <p role="status" className="intake-status">
        {extracted && extracted.workloads.length > availableRows
          ? "Remove a workload to make room for all extracted rows."
          : message}
      </p>
    </section>
  );
}
