import { Fragment, useMemo, useState } from "react";
import type { AuditReportData, AuditSeverity } from "../types";

type Props = {
  data: AuditReportData | null;
  loading?: boolean;
  error?: string | null;
};

const FILTERS: Array<"all" | AuditSeverity> = ["all", "critical", "warning", "info"];

function colorClass(severity: AuditSeverity) {
  if (severity === "critical") return "bg-red-100 text-red-700";
  if (severity === "warning") return "bg-yellow-100 text-yellow-800";
  return "bg-green-100 text-green-700";
}

export function AuditReport({ data, loading, error }: Props) {
  const [filter, setFilter] = useState<"all" | AuditSeverity>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const rows = useMemo(() => {
    if (!data) return [];
    if (filter === "all") return data.listings;
    return data.listings.filter((row) => row.issues.some((i) => i.severity === filter));
  }, [data, filter]);

  if (loading) return <section className="rounded-xl border border-slate-200 bg-white p-6">Loading report...</section>;
  if (error) return <section className="rounded-xl border border-red-300 bg-red-50 p-6 text-red-700">{error}</section>;
  if (!data) return <section className="rounded-xl border border-slate-200 bg-white p-6">Upload a CSV to see diagnostics.</section>;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold text-slate-900">Audit Report</h2>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">Critical</p>
          <p className="text-2xl font-bold text-red-800">{data.summary.critical}</p>
        </div>
        <div className="rounded border border-yellow-200 bg-yellow-50 p-3">
          <p className="text-sm text-yellow-700">Warning</p>
          <p className="text-2xl font-bold text-yellow-800">{data.summary.warning}</p>
        </div>
        <div className="rounded border border-green-200 bg-green-50 p-3">
          <p className="text-sm text-green-700">Info</p>
          <p className="text-2xl font-bold text-green-800">{data.summary.info}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`rounded px-3 py-1 text-sm ${filter === f ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded border border-slate-200 bg-slate-50 p-3 text-slate-600">No listings match this severity filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-slate-500">
                <th className="py-2 pr-3">Listing Title</th>
                <th className="py-2 pr-3">Overall Status</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <Fragment key={row.id}>
                  <tr key={row.id} className="border-b border-slate-100">
                    <td className="py-3 pr-3 text-slate-900">{row.title}</td>
                    <td className="py-3 pr-3">
                      <span className={`rounded px-2 py-1 text-xs font-medium ${row.overallStatus === "clean" ? "bg-slate-100 text-slate-700" : colorClass(row.overallStatus as AuditSeverity)}`}>
                        {row.overallStatus}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        className="rounded border px-2 py-1 text-sm"
                        onClick={() => setExpanded((prev) => ({ ...prev, [row.id]: !prev[row.id] }))}
                      >
                        {expanded[row.id] ? "Hide" : "Expand"}
                      </button>
                    </td>
                  </tr>
                  {expanded[row.id] && (
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <td colSpan={3} className="p-3">
                        {row.issues.length === 0 ? (
                          <p className="text-sm text-slate-600">No issues for this listing.</p>
                        ) : (
                          <ul className="space-y-2">
                            {row.issues.map((issue) => (
                              <li key={issue.id} className="rounded border border-slate-200 bg-white p-3">
                                <span className={`mr-2 rounded px-2 py-1 text-xs font-medium ${colorClass(issue.severity)}`}>{issue.severity}</span>
                                <p className="mt-2 text-sm text-slate-800">{issue.message}</p>
                                <p className="mt-1 text-sm text-slate-600">Suggested fix: {issue.suggestedFix}</p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
