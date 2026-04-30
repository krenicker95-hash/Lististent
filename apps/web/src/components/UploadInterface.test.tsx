import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UploadInterface } from "./UploadInterface";

vi.mock("../api", () => ({
  uploadCsv: vi.fn()
}));

import { uploadCsv } from "../api";

afterEach(() => {
  cleanup();
});

describe("UploadInterface", () => {
  it("accepts a csv file and starts upload", async () => {
    (uploadCsv as any).mockResolvedValue({
      uploadId: "u1",
      jobId: "j1",
      status: "completed",
      counts: { rowsRead: 2, rowsInserted: 2, rowsErrored: 0 },
      summary: { topErrorCodes: [] }
    });
    render(<UploadInterface onUploadComplete={vi.fn()} focusSignal={0} />);
    const input = document.querySelector("input[type='file']") as HTMLInputElement;
    const file = new File(["title,price,category,condition\nitem,10,a,b"], "test.csv", { type: "text/csv" });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Start Upload" }));
    await waitFor(() => expect(screen.getByText("Upload completed.")).toBeInTheDocument());
  });

  it("shows title mapping state when headers are missing", async () => {
    (uploadCsv as any).mockRejectedValue({ message: "Missing required headers: title" });
    render(<UploadInterface onUploadComplete={vi.fn()} focusSignal={0} />);
    const input = document.querySelector("input[type='file']") as HTMLInputElement;
    const file = new File(["bad,data"], "test.csv", { type: "text/csv" });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Start Upload" }));
    await waitFor(() => expect(screen.getByText(/Map the column that should be treated as Title/i)).toBeInTheDocument());
  });
});
