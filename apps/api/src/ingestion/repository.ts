import type { PoolClient } from "pg";
import { pool, withTransaction } from "../db.js";
import type { NormalizedListingInput, RowParseIssue } from "./types.js";

export async function createUploadAndJob(input: {
  tenantId: string;
  uploadedByUserId: string;
  sourceFilename: string;
  storageKey: string;
  fileSizeBytes: number;
}): Promise<{ uploadId: string; jobId: string }> {
  return withTransaction(async (client) => {
    const upload = await client.query<{ id: string }>(
      `INSERT INTO uploads (tenant_id, uploaded_by_user_id, source_filename, storage_key, file_size_bytes, status)
       VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING id`,
      [input.tenantId, input.uploadedByUserId, input.sourceFilename, input.storageKey, input.fileSizeBytes]
    );
    const job = await client.query<{ id: string }>(
      `INSERT INTO jobs (tenant_id, upload_id, status, started_at)
       VALUES ($1, $2, 'running', now()) RETURNING id`,
      [input.tenantId, upload.rows[0].id]
    );
    return { uploadId: upload.rows[0].id, jobId: job.rows[0].id };
  });
}

export async function persistParsingOutcome(input: {
  tenantId: string;
  uploadId: string;
  jobId: string;
  listings: NormalizedListingInput[];
  issues: RowParseIssue[];
}): Promise<void> {
  await withTransaction(async (client) => {
    await insertListings(client, input.tenantId, input.uploadId, input.jobId, input.listings);
    await insertIssues(client, input.tenantId, input.listings, input.issues);
    await client.query(`UPDATE uploads SET status = 'uploaded' WHERE id = $1`, [input.uploadId]);
    await client.query(`UPDATE jobs SET status = 'completed', completed_at = now() WHERE id = $1`, [input.jobId]);
  });
}

async function insertListings(
  client: PoolClient,
  tenantId: string,
  uploadId: string,
  jobId: string,
  listings: NormalizedListingInput[]
): Promise<void> {
  for (const listing of listings) {
    await client.query(
      `INSERT INTO listings
      (tenant_id, job_id, upload_id, source_row_number, ebay_listing_id, title, sku, category, condition, price, shipping_cost, currency_code, raw_payload)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)`,
      [
        tenantId,
        jobId,
        uploadId,
        listing.sourceRowNumber,
        listing.ebayListingId,
        listing.title,
        listing.sku,
        listing.category,
        listing.condition,
        listing.price,
        listing.shippingCost,
        listing.currencyCode,
        JSON.stringify(listing.rawPayload)
      ]
    );
  }
}

async function insertIssues(client: PoolClient, tenantId: string, listings: NormalizedListingInput[], issues: RowParseIssue[]): Promise<void> {
  if (issues.length === 0) return;
  const rowToListingId = new Map<number, string>();

  const existingListings = await client.query<{ id: string; source_row_number: number }>(
    `SELECT id, source_row_number FROM listings WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [tenantId, Math.max(listings.length, 1)]
  );
  for (const row of existingListings.rows) rowToListingId.set(row.source_row_number, row.id);

  for (const issue of issues) {
    let listingId = rowToListingId.get(issue.rowNumber);
    if (!listingId) {
      const synthetic = await client.query<{ id: string }>(
        `INSERT INTO listings
        (tenant_id, job_id, upload_id, source_row_number, title, category, condition, price, raw_payload)
        SELECT $1, j.id, j.upload_id, $3, '[INVALID_ROW]', 'unknown', 'unknown', 0, $4::jsonb
        FROM jobs j WHERE j.tenant_id = $1 ORDER BY j.created_at DESC LIMIT 1
        RETURNING id`,
        [tenantId, null, issue.rowNumber, JSON.stringify({ synthetic: true, rowNumber: issue.rowNumber })]
      );
      listingId = synthetic.rows[0]?.id;
      if (!listingId) continue;
      rowToListingId.set(issue.rowNumber, listingId);
    }
    await client.query(
      `INSERT INTO listing_issues (tenant_id, listing_id, issue_code, severity, message, details)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [tenantId, listingId, issue.issueCode, issue.severity, issue.message, JSON.stringify(issue.details)]
    );
  }
}

export async function markUploadFailed(uploadId: string, jobId: string, message: string): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(`UPDATE uploads SET status = 'failed' WHERE id = $1`, [uploadId]);
    await client.query(
      `UPDATE jobs SET status = 'failed', failed_at = now(), error_message = $2 WHERE id = $1`,
      [jobId, message.slice(0, 1000)]
    );
  });
}

export async function getUploadStatus(tenantId: string, uploadId: string): Promise<any | null> {
  const result = await pool.query(
    `SELECT u.id as upload_id, u.source_filename, u.status as upload_status, u.file_size_bytes, u.created_at,
            j.id as job_id, j.status as job_status, j.error_message,
            COUNT(l.id)::int as listings_count,
            COUNT(li.id)::int as issues_count
     FROM uploads u
     LEFT JOIN jobs j ON j.upload_id = u.id
     LEFT JOIN listings l ON l.upload_id = u.id
     LEFT JOIN listing_issues li ON li.tenant_id = u.tenant_id
     WHERE u.tenant_id = $1 AND u.id = $2
     GROUP BY u.id, j.id
     ORDER BY j.created_at DESC
     LIMIT 1`,
    [tenantId, uploadId]
  );
  return result.rows[0] ?? null;
}

export async function getUploadNotificationRecipient(uploadId: string): Promise<{ user_id: string; tenant_id: string; email: string; display_name: string | null } | null> {
  const result = await pool.query(
    `SELECT u.id as user_id, u.tenant_id, u.email, u.display_name
     FROM uploads up
     JOIN users u ON u.id = up.uploaded_by_user_id
     WHERE up.id = $1
     LIMIT 1`,
    [uploadId]
  );
  return result.rows[0] ?? null;
}
