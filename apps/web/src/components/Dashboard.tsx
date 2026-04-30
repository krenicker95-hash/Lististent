import type { DashboardSummary } from "../types";

type Props = {
  summary: DashboardSummary;
  onQuickUpload: () => void;
};

export function Dashboard({ summary, onQuickUpload }: Props) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <button
          type="button"
          onClick={onQuickUpload}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Quick Upload
        </button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Total Listings</p>
          <p className="text-3xl font-bold text-slate-900">{summary.totalListings}</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Total Issues</p>
          <p className="text-3xl font-bold text-slate-900">{summary.totalIssues}</p>
        </div>
      </div>
    </section>
  );
}

