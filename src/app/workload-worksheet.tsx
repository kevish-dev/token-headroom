"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CostReport, ReportDetails } from "./cost-report";
import { WorkloadForm } from "./workload-form";
import { optimizeWorkloads } from "@/lib/optimizer";

const subscribe = () => () => {};

export function WorkloadWorksheet() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [result, setResult] = useState<ReturnType<typeof optimizeWorkloads> | null>(null);
  const clearEstimate = useCallback(() => setResult(null), []);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);

  return (
    <>
      <div className="worksheet">
        {hydrated ? <WorkloadForm onEstimate={(workloads) => setResult(optimizeWorkloads(workloads))} onEdit={clearEstimate} /> : <p>Loading worksheet…</p>}
        <aside className="report" aria-live="polite">
          <h2 ref={heading} tabIndex={-1}>Cost estimate</h2>
          <CostReport result={result} />
        </aside>
      </div>
      {result && <ReportDetails result={result} />}
    </>
  );
}
