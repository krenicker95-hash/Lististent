export type ParsedRow = {
  rowNumber: number;
  raw: Record<string, string>;
};

export type NormalizedListingInput = {
  sourceRowNumber: number;
  ebayListingId: string | null;
  title: string;
  sku: string | null;
  category: string;
  condition: string;
  price: number;
  shippingCost: number | null;
  currencyCode: string | null;
  rawPayload: Record<string, string>;
};

export type RowParseIssue = {
  rowNumber: number;
  issueCode: string;
  severity: "warning" | "error";
  message: string;
  details: Record<string, unknown>;
};

export type ParseSummary = {
  rowsRead: number;
  rowsInserted: number;
  rowsErrored: number;
  topErrorCodes: Array<{ issueCode: string; count: number }>;
};

export type ParseResult = {
  validListings: NormalizedListingInput[];
  rowIssues: RowParseIssue[];
  summary: ParseSummary;
};

