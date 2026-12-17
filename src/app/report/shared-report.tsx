"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { decodeReport, type DashboardReport } from "@/lib/report-snapshot";
import { ResultsDashboard } from "../results/dashboard";

function listen(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export function SharedReport() {
  const hash = useSyncExternalStore(listen, () => window.location.hash.slice(1), () => "");
  const [state, setState] = useState<{ hash: string; report: DashboardReport | null }>();
  useEffect(() => {
    let active = true;
    void decodeReport(hash).then(
      (report) => { if (active) setState({ hash, report }); },
      () => { if (active) setState({ hash, report: null }); },
    );
    return () => { active = false; };
  }, [hash]);

  if (state?.hash !== hash) return <p role="status">Loading shared report…</p>;
  if (!state.report) return <p role="alert">This link does not contain a readable cost report.</p>;
  return <ResultsDashboard key={hash} report={state.report} />;
}
