import { useState } from "react";
import { Dashboard } from "./components/Dashboard";
import { UploadInterface } from "./components/UploadInterface";
import { AuditReport } from "./components/AuditReport";
import { fetchAuditReport } from "./api";
import type { AuditReportData, DashboardSummary, UploadResponse } from "./types";

const initialSummary: DashboardSummary = {
  totalListings: 0,
  totalIssues: 0
};

export default function App() {
  const [summary, setSummary] = useState(initialSummary);
  const [focusSignal, setFocusSignal] = useState(0);
  const [report, setReport] = useState<AuditReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  async function onUploadComplete(result: UploadResponse) {
    setSummary((prev) => ({
      totalListings: prev.totalListings + (result.counts?.rowsInserted ?? 0),
      totalIssues: prev.totalIssues + (result.counts?.rowsErrored ?? 0)
    }));
    setReportLoading(true);
    setReportError(null);
    try {
      const data = await fetchAuditReport(result.uploadId, result);
      setReport(data);
    } catch (error: any) {
      setReportError(String(error?.message ?? "Could not load audit report."));
    } finally {
      setReportLoading(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-6 bg-slate-50 p-6">
      <Dashboard summary={summary} onQuickUpload={() => setFocusSignal((v) => v + 1)} />
      <UploadInterface onUploadComplete={onUploadComplete} focusSignal={focusSignal} />
      <AuditReport data={report} loading={reportLoading} error={reportError} />
    </main>
  );
}
