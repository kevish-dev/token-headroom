"use client";

import { useState, useSyncExternalStore } from "react";
import { WorkloadForm } from "./workload-form";
import type { Workload } from "@/lib/workloads";

const subscribe = () => () => {};

export function WorkloadWorksheet() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [workloads, setWorkloads] = useState<Workload[] | null>(null);

  return (
    <div className="worksheet">
      {hydrated ? <WorkloadForm onEstimate={setWorkloads} onEdit={() => setWorkloads(null)} /> : <p>Loading worksheet…</p>}
      <aside className="report" aria-live="polite">
        <h2>Monthly baseline</h2>
        <p>{workloads ? `${workloads.length} workload${workloads.length === 1 ? "" : "s"} ready to estimate.` : "Calculate spend to see your monthly baseline."}</p>
      </aside>
    </div>
  );
}
