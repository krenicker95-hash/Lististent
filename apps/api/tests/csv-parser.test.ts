import { describe, expect, it } from "vitest";
import { parseCsv } from "../src/ingestion/csv.parser.js";

describe("parseCsv", () => {
  it("parses valid rows and normalizes fields", () => {
    const csv = Buffer.from(
      "title,price,category,condition,sku,shipping_cost,currency_code\n" +
        "Item A,19.99,Electronics,Used,SKU-1,4.50,USD\n"
    );
    const result = parseCsv(csv);
    expect(result.summary.rowsRead).toBe(1);
    expect(result.summary.rowsInserted).toBe(1);
    expect(result.summary.rowsErrored).toBe(0);
    expect(result.validListings[0].price).toBe(19.99);
  });

  it("captures row-level parse errors and keeps valid rows", () => {
    const csv = Buffer.from(
      "title,price,category,condition\n" +
        "Valid,20,Collectibles,New\n" +
        "Broken,abc,Collectibles,New\n"
    );
    const result = parseCsv(csv);
    expect(result.summary.rowsRead).toBe(2);
    expect(result.summary.rowsInserted).toBe(1);
    expect(result.summary.rowsErrored).toBeGreaterThan(0);
  });

  it("fails when required headers are missing", () => {
    const csv = Buffer.from("title,price,condition\nItem,10,Used\n");
    expect(() => parseCsv(csv)).toThrow(/Missing required headers/);
  });
});

