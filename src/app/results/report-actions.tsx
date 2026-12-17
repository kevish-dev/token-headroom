"use client";

import { useState } from "react";
import { encodeReport, savedReportKey, type DashboardReport } from "@/lib/report-snapshot";
import { reportPath, socialLinks } from "@/lib/report-links";

export function ReportActions({ report, onEdit }: { report: DashboardReport; onEdit?: () => void }) {
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [sharing, setSharing] = useState(false);

  function save() {
    try {
      localStorage.setItem(savedReportKey, JSON.stringify(report));
      setMessage("Report saved on this device.");
    } catch {
      setMessage("This browser couldn’t save the report. You can still copy a share link.");
    }
  }

  async function share() {
    setSharing(true);
    setMessage("");
    try {
      const identity = report.reportIdentity;
      const url = new URL(identity ? reportPath(identity) : "/report", window.location.origin);
      if (!identity) url.hash = await encodeReport(report);
      setLink(url.href);
      setMessage("Share link ready. Anyone with the link can see this report.");
    } catch {
      setMessage("Couldn’t create a share link. Try saving on this device.");
    } finally {
      setSharing(false);
    }
  }

  const social = link && report.reportIdentity ? socialLinks(link) : null;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {onEdit && <button type="button" className="button secondary" onClick={onEdit}>Edit workloads</button>}
        <button type="button" className="button secondary" onClick={save}>Save report</button>
        <button type="button" className="button primary" onClick={() => void share()} disabled={sharing}>{sharing ? "Preparing link…" : "Share report"}</button>
      </div>
      <p className="result-feedback" role="status">{message}</p>
      {link && (
        <div className="result-share">
          <label htmlFor="report-link">Share link</label>
          <div className="flex min-w-0 flex-wrap gap-2">
            <input className="result-input flex-1" id="report-link" value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
            <button className="button secondary" type="button" onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                setMessage("Link copied. Share it only with people who can see this workload data.");
              } catch {
                setMessage("Select the link and copy it manually.");
              }
            }}>Copy link</button>
          </div>
          {social && <div className="mt-2 flex flex-wrap gap-2">
            <a className="button secondary" href={social.linkedIn} target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>
            <a className="button secondary" href={social.x} target="_blank" rel="noopener noreferrer">Share on X</a>
          </div>}
        </div>
      )}
    </div>
  );
}
