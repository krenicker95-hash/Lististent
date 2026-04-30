import { parse } from "csv-parse/sync";
import type { NormalizedListingInput, ParseResult, ParsedRow, RowParseIssue } from "./types.js";

const REQUIRED_HEADERS = ["title", "price", "category", "condition"] as const;

const HEADER_ALIASES: Record<string, string> = {
  "item title": "title",
  "listing title": "title",
  "start price": "price",
  "item price": "price",
  "primary category": "category",
  "item category": "category",
  "item condition": "condition",
  "listing id": "ebay_listing_id",
  "item id": "ebay_listing_id",
  "ship cost": "shipping_cost",
  shipping: "shipping_cost",
  currency: "currency_code"
};

function normalizeHeader(value: string): string {
  const trimmed = value.trim().toLowerCase();
  return HEADER_ALIASES[trimmed] ?? trimmed.replace(/\s+/g, "_");
}

function toNumber(value: string): number | null {
  const cleaned = value.replace(/[$,]/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseCsv(buffer: Buffer): ParseResult {
  const text = buffer.toString("utf8");
  const records = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  }) as Record<string, string>[];

  if (records.length === 0) {
    throw new Error("CSV file is empty.");
  }

  const headers = Object.keys(records[0]).map(normalizeHeader);
  const missing = REQUIRED_HEADERS.filter((required) => !headers.includes(required));
  if (missing.length > 0) {
    throw new Error(`Missing required headers: ${missing.join(", ")}`);
  }

  const rows: ParsedRow[] = records.map((record, index) => {
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(record)) {
      normalized[normalizeHeader(key)] = String(value ?? "").trim();
    }
    return { rowNumber: index + 2, raw: normalized };
  });

  const validListings: NormalizedListingInput[] = [];
  const rowIssues: RowParseIssue[] = [];

  for (const row of rows) {
    const title = row.raw.title ?? "";
    const category = row.raw.category ?? "";
    const condition = row.raw.condition ?? "";
    const priceNumber = toNumber(row.raw.price ?? "");
    const shippingNumber = toNumber(row.raw.shipping_cost ?? "");

    const issues: RowParseIssue[] = [];
    if (!title) {
      issues.push({
        rowNumber: row.rowNumber,
        issueCode: "missing_title",
        severity: "error",
        message: "Title is required.",
        details: {}
      });
    }
    if (!category) {
      issues.push({
        rowNumber: row.rowNumber,
        issueCode: "missing_category",
        severity: "error",
        message: "Category is required.",
        details: {}
      });
    }
    if (!condition) {
      issues.push({
        rowNumber: row.rowNumber,
        issueCode: "missing_condition",
        severity: "error",
        message: "Condition is required.",
        details: {}
      });
    }
    if (priceNumber === null) {
      issues.push({
        rowNumber: row.rowNumber,
        issueCode: "invalid_price",
        severity: "error",
        message: "Price must be a numeric value.",
        details: { rawPrice: row.raw.price ?? "" }
      });
    }
    if ((row.raw.shipping_cost ?? "") && shippingNumber === null) {
      issues.push({
        rowNumber: row.rowNumber,
        issueCode: "invalid_shipping_cost",
        severity: "error",
        message: "Shipping cost must be numeric when provided.",
        details: { rawShippingCost: row.raw.shipping_cost ?? "" }
      });
    }

    if (issues.length > 0 || priceNumber === null) {
      rowIssues.push(...issues);
      continue;
    }

    validListings.push({
      sourceRowNumber: row.rowNumber,
      ebayListingId: row.raw.ebay_listing_id || null,
      title,
      sku: row.raw.sku || null,
      category,
      condition,
      price: priceNumber,
      shippingCost: shippingNumber,
      currencyCode: row.raw.currency_code || null,
      rawPayload: row.raw
    });
  }

  const counts = new Map<string, number>();
  for (const issue of rowIssues) counts.set(issue.issueCode, (counts.get(issue.issueCode) ?? 0) + 1);

  return {
    validListings,
    rowIssues,
    summary: {
      rowsRead: rows.length,
      rowsInserted: validListings.length,
      rowsErrored: rowIssues.length,
      topErrorCodes: Array.from(counts.entries())
        .map(([issueCode, count]) => ({ issueCode, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
    }
  };
}

