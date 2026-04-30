export type DashboardSummary = {
  totalListings: number;
  totalIssues: number;
};

export type UploadResponse = {
  uploadId: string;
  jobId: string;
  status: string;
  counts: {
    rowsRead: number;
    rowsInserted: number;
    rowsErrored: number;
  };
  summary: {
    topErrorCodes: Array<{ issueCode: string; count: number }>;
  };
};

export type UploadState = "idle" | "uploading" | "success" | "error" | "needsTitleMapping";

export type AuditSeverity = "critical" | "warning" | "info";
export type ListingOverallStatus = "critical" | "warning" | "info" | "clean";

export type AuditIssue = {
  id: string;
  severity: AuditSeverity;
  message: string;
  suggestedFix: string;
};

export type AuditListingRow = {
  id: string;
  title: string;
  overallStatus: ListingOverallStatus;
  issues: AuditIssue[];
};

export type AuditReportData = {
  summary: {
    critical: number;
    warning: number;
    info: number;
  };
  listings: AuditListingRow[];
};
