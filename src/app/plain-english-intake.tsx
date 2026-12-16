"use client";

import { useState } from "react";
import { intakeInputLimit, intakeLineLimit, intakeResultSchema, type IntakeResult } from "@/lib/intake";

type IntakeProps = {
  full: boolean;
  onApply: (result: IntakeResult) => boolean;
};

export function PlainEnglishIntake({ full, onApply }: IntakeProps) {
  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [message, setMessage] = useState("");

  async function extract() {
    if (!description.trim() || extracting || full) return;
    setExtracting(true);
    setMessage("");

    try {
      const response = await fetch("/api/workload/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ description }),
      });
      const payload: unknown = await response.json();
      if (!response.ok && payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
        setMessage(payload.message);
        return;
      }
      const result = intakeResultSchema.safeParse(payload);
      if (!response.ok || !result.success) throw new Error("Invalid extraction response");
      if (!onApply(result.data)) {
        setMessage("There isn’t room for every extracted workload. Remove a row or describe fewer workloads.");
        return;
      }
      const count = result.data.workloads.length;
      setMessage(`Added ${count} workload${count === 1 ? "" : "s"}. Check inferred values and fill in missing fields below.`);
      setDescription("");
    } catch {
      setMessage("Extraction didn’t finish. Your draft is unchanged. Enter your workload manually below.");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <details className="intake">
      <summary className="intake-heading">
        <span>Describe with AI</span>
        <span className="intake-provider">Optional, powered by Groq</span>
      </summary>
      <div className="intake-body">
        <label className="intake-label" htmlFor="intake-description">
          Describe up to {intakeLineLimit} workloads. Include the model, request volume, and average tokens if you know them.
        </label>
        <textarea id="intake-description" rows={3} maxLength={intakeInputLimit} value={description}
          aria-describedby="intake-privacy" disabled={extracting}
          placeholder="Our support bot uses GPT-6.2 Sol for 40,000 chats a month, about 1,500 input and 500 output tokens each."
          onChange={(event) => { setDescription(event.target.value); setMessage(""); }} />
        <div className="intake-actions">
          <button className="button secondary" type="button" disabled={extracting || !description.trim() || full}
            onClick={extract}>{extracting ? "Extracting…" : "Extract workloads"}</button>
          <span className="intake-privacy" id="intake-privacy">Only this description goes to Groq. Leave out secrets and personal data.</span>
        </div>
        <p role="status" className="intake-status">{full ? "Workload limit reached. Delete a row to add more." : message}</p>
      </div>
    </details>
  );
}
