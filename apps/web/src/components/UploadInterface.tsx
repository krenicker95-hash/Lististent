import { useEffect, useRef, useState } from "react";
import { uploadCsv } from "../api";
import type { UploadResponse, UploadState } from "../types";

type Props = {
  onUploadComplete: (result: UploadResponse) => void;
  focusSignal: number;
};

const MAX_BYTES = 5 * 1024 * 1024;

export function UploadInterface({ onUploadComplete, focusSignal }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<File | null>(null);
  const [state, setState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [titleColumn, setTitleColumn] = useState("");

  useEffect(() => {
    if (focusSignal && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusSignal]);

  function validateFile(file: File): string | null {
    if (!file.name.toLowerCase().endsWith(".csv")) return "Only CSV files are supported.";
    if (file.size > MAX_BYTES) return "File is too large (max 5MB).";
    return null;
  }

  function setFile(file: File | null) {
    if (!file) return;
    const message = validateFile(file);
    if (message) {
      setState("error");
      setError(message);
      return;
    }
    setError(null);
    setState("idle");
    setSelected(file);
  }

  async function runUpload(useTitleMapping = false) {
    if (!selected) {
      setState("error");
      setError("Select a CSV file first.");
      return;
    }
    setState("uploading");
    setProgress(0);
    setError(null);
    try {
      const result = await uploadCsv(selected, useTitleMapping ? titleColumn : undefined, setProgress);
      setState("success");
      onUploadComplete(result);
    } catch (err: any) {
      const message = String(err?.message ?? "Upload failed.");
      if (message.toLowerCase().includes("missing required headers")) {
        setState("needsTitleMapping");
        setError("Headers were unrecognized. Map your Title column and retry.");
      } else {
        setState("error");
        setError(message);
      }
    }
  }

  return (
    <section ref={cardRef} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 text-xl font-semibold text-slate-900">Upload CSV</h2>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          setFile(e.dataTransfer.files?.[0] ?? null);
        }}
        className="rounded-lg border-2 border-dashed border-slate-300 p-6 text-center"
      >
        <p className="text-slate-700">Drag and drop your CSV here</p>
        <p className="my-2 text-sm text-slate-500">or</p>
        <button type="button" className="rounded border px-3 py-1" onClick={() => fileRef.current?.click()}>
          Choose File
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        {selected && <p className="mt-3 text-sm text-slate-600">Selected: {selected.name}</p>}
      </div>

      {state === "uploading" && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-slate-700">Uploading... {progress}%</p>
          <div className="h-2 w-full rounded bg-slate-200">
            <div className="h-2 rounded bg-slate-800" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {state === "needsTitleMapping" && (
        <div className="mt-4 rounded border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm text-amber-900">Map the column that should be treated as Title.</p>
          <input
            value={titleColumn}
            onChange={(e) => setTitleColumn(e.target.value)}
            placeholder="e.g. Item title"
            className="mt-2 w-full rounded border border-amber-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => runUpload(true)}
            className="mt-3 rounded bg-amber-700 px-3 py-2 text-sm text-white"
          >
            Retry With Mapping
          </button>
        </div>
      )}

      {error && state !== "needsTitleMapping" && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {state === "success" && <p className="mt-3 text-sm text-green-700">Upload completed.</p>}

      <button
        type="button"
        onClick={() => runUpload(false)}
        className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
      >
        Start Upload
      </button>
    </section>
  );
}
