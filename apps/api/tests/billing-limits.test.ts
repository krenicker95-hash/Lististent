import { describe, expect, it, vi } from "vitest";
import { getTierLimit } from "../src/billing/limits.js";
import { processCsvUpload } from "../src/ingestion/service.js";

vi.mock("../src/billing/limits.js", async () => {
  const actual: any = await vi.importActual("../src/billing/limits.js");
  return {
    ...actual,
    resolveTenantTier: vi.fn(async () => "free")
  };
});

vi.mock("../src/ingestion/repository.js", () => ({
  createUploadAndJob: vi.fn(async () => ({ uploadId: "u1", jobId: "j1" })),
  persistParsingOutcome: vi.fn(async () => undefined),
  markUploadFailed: vi.fn(async () => undefined),
  getUploadStatus: vi.fn(async () => null)
}));

describe("tier limits", () => {
  it("returns expected hard limits", () => {
    expect(getTierLimit("free")).toBe(20);
    expect(getTierLimit("basic")).toBe(200);
    expect(getTierLimit("pro")).toBe(Number.POSITIVE_INFINITY);
  });

  it("rejects free tier uploads above 20 rows", async () => {
    const rows = ["title,price,category,condition"];
    for (let i = 0; i < 21; i += 1) rows.push(`Item ${i},10,Category,New`);
    const csv = Buffer.from(rows.join("\n"));
    await expect(
      processCsvUpload({
        tenantId: "t1",
        userId: "u1",
        sourceFilename: "x.csv",
        fileBuffer: csv,
        fileSizeBytes: csv.length
      })
    ).rejects.toMatchObject({ statusCode: 402 });
  });
});

