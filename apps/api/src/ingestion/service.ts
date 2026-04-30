import crypto from "node:crypto";
import { getTierLimit, resolveTenantTier } from "../billing/limits.js";
import { sendAuditCompleteEmail } from "../notifications/service.js";
import { parseCsv } from "./csv.parser.js";
import { createUploadAndJob, getUploadNotificationRecipient, getUploadStatus, markUploadFailed, persistParsingOutcome } from "./repository.js";

export class IngestionError extends Error {
  statusCode: number;
  details?: Record<string, unknown>;
  constructor(message: string, statusCode = 400, details?: Record<string, unknown>) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export async function processCsvUpload(input: {
  tenantId: string;
  userId: string;
  sourceFilename: string;
  fileBuffer: Buffer;
  fileSizeBytes: number;
}) {
  const storageKey = `${input.tenantId}/${Date.now()}-${crypto.randomUUID()}.csv`;
  const uploadJob = await createUploadAndJob({
    tenantId: input.tenantId,
    uploadedByUserId: input.userId,
    sourceFilename: input.sourceFilename,
    storageKey,
    fileSizeBytes: input.fileSizeBytes
  });

  try {
    const parsed = parseCsv(input.fileBuffer);
    const tier = await resolveTenantTier(input.tenantId);
    const limit = getTierLimit(tier);
    if (Number.isFinite(limit) && parsed.summary.rowsRead > limit) {
      const message = `Audit limit exceeded for tier ${tier}. Limit ${limit}, attempted ${parsed.summary.rowsRead}.`;
      await markUploadFailed(uploadJob.uploadId, uploadJob.jobId, message);
      throw new IngestionError("Audit limit exceeded for current plan.", 402, {
        tier,
        limit,
        attempted: parsed.summary.rowsRead
      });
    }
    await persistParsingOutcome({
      tenantId: input.tenantId,
      uploadId: uploadJob.uploadId,
      jobId: uploadJob.jobId,
      listings: parsed.validListings,
      issues: parsed.rowIssues
    });
    const recipient = await getUploadNotificationRecipient(uploadJob.uploadId);
    if (recipient) {
      await sendAuditCompleteEmail({
        userId: recipient.user_id,
        tenantId: recipient.tenant_id,
        uploadId: uploadJob.uploadId,
        email: recipient.email,
        displayName: recipient.display_name,
        rowsRead: parsed.summary.rowsRead,
        rowsInserted: parsed.summary.rowsInserted,
        rowsErrored: parsed.summary.rowsErrored
      });
    }
    return {
      uploadId: uploadJob.uploadId,
      jobId: uploadJob.jobId,
      status: "completed",
      counts: {
        rowsRead: parsed.summary.rowsRead,
        rowsInserted: parsed.summary.rowsInserted,
        rowsErrored: parsed.summary.rowsErrored
      },
      summary: {
        topErrorCodes: parsed.summary.topErrorCodes
      }
    };
  } catch (error) {
    if (error instanceof IngestionError && error.statusCode === 402) throw error;
    const message = error instanceof Error ? error.message : "CSV processing failed.";
    await markUploadFailed(uploadJob.uploadId, uploadJob.jobId, message);
    throw new IngestionError(message.includes("Missing required headers") ? message : "CSV processing failed.", message.includes("Missing required headers") ? 422 : 500);
  }
}

export async function fetchUploadStatus(tenantId: string, uploadId: string) {
  const row = await getUploadStatus(tenantId, uploadId);
  if (!row) throw new IngestionError("Upload not found.", 404);
  return {
    uploadId: row.upload_id,
    sourceFilename: row.source_filename,
    uploadStatus: row.upload_status,
    fileSizeBytes: row.file_size_bytes,
    createdAt: row.created_at,
    job: {
      jobId: row.job_id,
      status: row.job_status,
      errorMessage: row.error_message
    },
    counts: {
      rowsInserted: row.listings_count,
      rowsErrored: row.issues_count
    }
  };
}
