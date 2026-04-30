import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AuditReport } from "./AuditReport";

const sample = {
  summary: { critical: 1, warning: 1, info: 1 },
  listings: [
    {
      id: "l1",
      title: "Listing A",
      overallStatus: "critical" as const,
      issues: [{ id: "i1", severity: "critical" as const, message: "Critical issue", suggestedFix: "Fix now" }]
    },
    {
      id: "l2",
      title: "Listing B",
      overallStatus: "warning" as const,
      issues: [{ id: "i2", severity: "warning" as const, message: "Warning issue", suggestedFix: "Fix soon" }]
    }
  ]
};

describe("AuditReport", () => {
  afterEach(() => cleanup());

  it("renders severity summary", () => {
    render(<AuditReport data={sample} />);
    expect(screen.getByText("Audit Report")).toBeInTheDocument();
    expect(screen.getAllByText("Critical").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Warning").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Info").length).toBeGreaterThan(0);
  });

  it("filters rows by severity", () => {
    render(<AuditReport data={sample} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Critical" })[0]);
    expect(screen.getByText("Listing A")).toBeInTheDocument();
    expect(screen.queryByText("Listing B")).not.toBeInTheDocument();
  });

  it("expands rows and shows issue details and suggested fix", () => {
    render(<AuditReport data={sample} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Expand" })[0]);
    expect(screen.getByText("Critical issue")).toBeInTheDocument();
    expect(screen.getByText(/Suggested fix: Fix now/)).toBeInTheDocument();
  });
});
