import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("shows empty report state before uploads", () => {
    render(<App />);
    expect(screen.getByText("Upload a CSV to see diagnostics.")).toBeInTheDocument();
  });
});

