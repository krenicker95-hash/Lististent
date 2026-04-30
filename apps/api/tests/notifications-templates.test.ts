import { describe, expect, it } from "vitest";
import { auditCompleteTemplate, reengagementTemplate, welcomeEmailTemplate } from "../src/notifications/templates.js";

describe("notification templates", () => {
  it("renders welcome template with quick-start link", () => {
    const t = welcomeEmailTemplate({ displayName: "Alex", tenantName: "Acme" });
    expect(t.subject).toContain("Welcome");
    expect(t.html).toContain("quick-start");
  });

  it("renders audit-complete counts", () => {
    const t = auditCompleteTemplate({ displayName: "Alex", rowsRead: 10, rowsInserted: 9, rowsErrored: 1 });
    expect(t.html).toContain("Rows read: 10");
    expect(t.html).toContain("Rows inserted: 9");
  });

  it("renders reengagement message", () => {
    const t = reengagementTemplate({ displayName: "Alex" });
    expect(t.subject).toContain("miss");
  });
});

