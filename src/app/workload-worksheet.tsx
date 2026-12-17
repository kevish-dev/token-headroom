"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dashboardReportSchema, savedReportKey, type DashboardReport } from "@/lib/report-snapshot";
import { emptyWorkload, type Workload, type WorkloadDraft } from "@/lib/workloads";
import { ResultsDashboard } from "./results/dashboard";
import { WorkloadForm } from "./workload-form";

const subscribe = () => () => {};
type State = { kind: "empty" | "loading" } | { kind: "error"; message: string } | { kind: "ready"; report: DashboardReport };

function toDraft(workload: DashboardReport["lines"][number]["workload"]): WorkloadDraft {
  return {
    ...emptyWorkload(workload.id), ...workload,
    monthlyRequests: String(workload.monthlyRequests),
    inputTokens: String(workload.inputTokens),
    outputTokens: String(workload.outputTokens),
    repeatedPrefix: String(workload.repeatedPrefix),
    batchableShare: String(workload.batchableShare),
  };
}

export function WorkloadWorksheet() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [state, setState] = useState<State>({ kind: "empty" });
  const [form, setForm] = useState<{ key: number; rows?: WorkloadDraft[] }>({ key: 0 });
  const [savedSource, setSavedSource] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = useRef<AbortController | null>(null);

  const clearEstimate = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setState({ kind: "empty" });
  }, []);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (state.kind === "ready" || state.kind === "error") heading.current?.focus();
  }, [state]);

  async function calculate(workloads: Workload[]) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setSavedSource(false);
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/optimize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        body: JSON.stringify({ workloads }),
      });
      if (!response.ok) throw new Error("Optimizer request failed.");
      const report = dashboardReportSchema.parse(await response.json());
      if (pending.current === controller) setState({ kind: "ready", report });
    } catch {
      if (pending.current === controller) setState({ kind: "error", message: "Couldn’t calculate this report. Your workloads are still here. Try Calculate spend again." });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function openSaved() {
    pending.current?.abort();
    pending.current = null;
    try {
      const value = localStorage.getItem(savedReportKey);
      if (!value) {
        setState({ kind: "error", message: "There is no saved report on this device." });
        return;
      }
      setSavedSource(true);
      setState({ kind: "ready", report: dashboardReportSchema.parse(JSON.parse(value)) });
    } catch {
      setState({ kind: "error", message: "This browser couldn’t read the saved report." });
    }
  }

  function edit(report: DashboardReport) {
    if (savedSource) {
      setForm(({ key }) => ({ key: key + 1, rows: report.lines.map(({ workload }) => toDraft(workload)) }));
    }
    clearEstimate();
    document.getElementById("workload-heading")?.focus();
    if (savedSource) requestAnimationFrame(() => document.getElementById("workload-heading")?.focus());
  }

  return (
    <div className={state.kind === "ready" ? "worksheet-results" : "worksheet"}>
      <div className="min-w-0">
        {hydrated ? <WorkloadForm key={form.key} initialRows={form.rows} onEstimate={calculate} onEdit={clearEstimate} calculating={state.kind === "loading"} />
          : <p>Loading worksheet…</p>}
      </div>
      <aside className={state.kind === "ready" ? "results-area" : "report"} aria-labelledby="cost-results-heading">
        <h2 id="cost-results-heading" ref={heading} tabIndex={-1}>Cost estimate</h2>
        {state.kind === "ready" ? <ResultsDashboard key={JSON.stringify(state.report.lines.map(({ workload }) => workload))} report={state.report} onEdit={() => edit(state.report)} /> : (
          <div className="report-empty" aria-busy={state.kind === "loading"}>
            {state.kind === "loading"
              ? <p role="status">Calculating savings and comparing eligible models…</p>
              : state.kind === "error" ? <p role="alert">{state.message}</p>
                : <p>Calculate spend to compare your current bill with an optimized plan.</p>}
            <button type="button" className="report-open" onClick={openSaved}>Open saved report</button>
          </div>
        )}
      </aside>
    </div>
  );
}
