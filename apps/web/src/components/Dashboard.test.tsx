import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dashboard } from "./Dashboard";

describe("Dashboard", () => {
  it("renders summary stats and quick-upload button", () => {
    render(<Dashboard summary={{ totalListings: 12, totalIssues: 4 }} onQuickUpload={vi.fn()} />);
    expect(screen.getByText("Total Listings")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Total Issues")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quick Upload" })).toBeInTheDocument();
  });
});

