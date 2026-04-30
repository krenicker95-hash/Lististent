import Busboy from "busboy";
import type { Request, Response } from "express";
import { fetchUploadStatus, IngestionError, processCsvUpload } from "./service.js";

const MAX_CSV_BYTES = 5 * 1024 * 1024;

function handleError(error: unknown, res: Response): void {
  if (error instanceof IngestionError) {
    res.status(error.statusCode).json({ error: error.message, ...(error.details ? { details: error.details } : {}) });
    return;
  }
  res.status(500).json({ error: "Internal server error." });
}

function parseMultipartCsv(req: Request): Promise<{ fileBuffer: Buffer; sourceFilename: string; fileSizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const busboy = Busboy({ headers: req.headers, limits: { files: 1, fileSize: MAX_CSV_BYTES } });
    const chunks: Buffer[] = [];
    let filename = "upload.csv";
    let fileSize = 0;
    let found = false;

    busboy.on("file", (fieldname, file, info) => {
      if (fieldname !== "file") {
        file.resume();
        return;
      }
      found = true;
      filename = info.filename || filename;
      file.on("data", (chunk: Buffer) => {
        fileSize += chunk.length;
        chunks.push(chunk);
      });
      file.on("limit", () => reject(new IngestionError("File too large.", 413)));
    });

    busboy.on("field", (name, value) => {
      if (name === "sourceFilename" && value.trim()) filename = value.trim();
    });
    busboy.on("finish", () => {
      if (!found) return reject(new IngestionError("Missing CSV file input `file`.", 400));
      if (!filename.toLowerCase().endsWith(".csv")) return reject(new IngestionError("Only .csv files are supported.", 400));
      resolve({ fileBuffer: Buffer.concat(chunks), sourceFilename: filename, fileSizeBytes: fileSize });
    });
    busboy.on("error", (err) => reject(err));
    req.pipe(busboy);
  });
}

export async function uploadCsvHandler(req: Request, res: Response): Promise<void> {
  try {
    if (!req.auth?.tenantId || !req.auth.userId) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const parsed = await parseMultipartCsv(req);
    const result = await processCsvUpload({
      tenantId: req.auth.tenantId,
      userId: req.auth.userId,
      sourceFilename: parsed.sourceFilename,
      fileBuffer: parsed.fileBuffer,
      fileSizeBytes: parsed.fileSizeBytes
    });
    res.status(201).json(result);
  } catch (error) {
    handleError(error, res);
  }
}

export async function getUploadStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    if (!req.auth?.tenantId) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const result = await fetchUploadStatus(req.auth.tenantId, req.params.uploadId);
    res.status(200).json(result);
  } catch (error) {
    handleError(error, res);
  }
}
