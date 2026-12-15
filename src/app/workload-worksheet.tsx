"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CostReport } from "./cost-report";
import { WorkloadForm } from "./workload-form";
import { estimateBaseline } from "@/lib/cost";

const subscribe = () => () => {};

export function WorkloadWorksheet() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [result, setResult] = useState<ReturnType<typeof estimateBaseline> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);

  return (
    <div className="worksheet">
      {hydrated ? <WorkloadForm onEstimate={(workloads) => setResult(estimateBaseline(workloads))} onEdit={() => setResult(null)} /> : <p>Loading worksheet…</p>}
      <aside className="report" aria-live="polite">
        <h2 ref={heading} tabIndex={-1}>Monthly baseline</h2>
        <CostReport result={result} />
      </aside>
    </div>
  );
}
