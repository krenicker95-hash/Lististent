import type { AuditIssue, AuditListingRow, AuditReportData, AuditSeverity, UploadResponse } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api/v1";

export async function uploadCsv(file: File, titleColumn?: string, onProgress?: (pct: number) => void): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("sourceFilename", file.name);
  if (titleColumn) form.append("titleColumn", titleColumn);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/uploads`, true);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = () => {
      const payload = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload as UploadResponse);
        return;
      }
      reject({ status: xhr.status, message: payload.error ?? "Upload failed." });
    };
    xhr.onerror = () => reject({ status: 0, message: "Network error while uploading." });
    xhr.send(form);
  });
}

function severityForIssueCode(issueCode: string): AuditSeverity {
  if (issueCode.includes("missing") || issueCode.includes("invalid")) return "warning";
  if (issueCode.includes("critical")) return "critical";
  return "info";
}

function suggestedFixForCode(code: string): string {
  if (code.includes("missing_title")) return "Map or populate a clear listing title in your CSV.";
  if (code.includes("invalid_price")) return "Use numeric price values only (e.g., 19.99).";
  if (code.includes("missing_category")) return "Provide a valid eBay category for each listing.";
  if (code.includes("missing_condition")) return "Set listing condition values such as New or Used.";
  return "Review this row and correct the source CSV value.";
}

export async function fetchAuditReport(uploadIdOrReportId: string, uploadResult?: UploadResponse | null): Promise<AuditReportData> {
  try {
    const response = await fetch(`${API_BASE}/reports/${uploadIdOrReportId}`, { credentials: "include" });
    if (!response.ok) throw new Error("Report endpoint unavailable.");
    const payload = await response.json();
    return payload as AuditReportData;
  } catch {
    const top = uploadResult?.summary?.topErrorCodes ?? [];
    const issues: AuditIssue[] = top.map((e, idx) => ({
      id: `issue-${idx}`,
      severity: severityForIssueCode(e.issueCode),
      message: `${e.issueCode} (${e.count})`,
      suggestedFix: suggestedFixForCode(e.issueCode)
    }));
    const rowsInserted = uploadResult?.counts?.rowsInserted ?? 0;
    const fallbackListings: AuditListingRow[] = Array.from({ length: Math.max(rowsInserted, 1) }).map((_, i) => ({
      id: `listing-${i + 1}`,
      title: rowsInserted > 0 ? `Parsed Listing ${i + 1}` : "No parsed listings yet",
      overallStatus: issues[0]?.severity ?? "clean",
      issues: i === 0 ? issues : []
    }));
    return {
      summary: {
        critical: issues.filter((i) => i.severity === "critical").length,
        warning: issues.filter((i) => i.severity === "warning").length,
        info: issues.filter((i) => i.severity === "info").length
      },
      listings: fallbackListings
    };
  }
}
