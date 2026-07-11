"use client";

import { useCallback, useMemo, useState } from "react";
import Papa from "papaparse";
import { Loader2, RotateCcw, AlertCircle } from "lucide-react";

import FileDropzone from "@/components/FileDropzone";
import PreviewTable from "@/components/PreviewTable";
import ResultsTable from "@/components/ResultsTable";
import SkippedList from "@/components/SkippedList";
import StatCard from "@/components/StatCard";
import ThemeToggle from "@/components/ThemeToggle";
import MappingMotif from "@/components/MappingMotif";
import { processCsvFile } from "@/lib/api";
import type { ProcessCsvResponse, RawCsvRow } from "@/lib/types";

type Stage = "idle" | "previewing" | "processing" | "done";

export default function Home() {
  const [stage, setStage] = useState<Stage>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<RawCsvRow[]>([]);
  const [totalRowCount, setTotalRowCount] = useState(0);
  const [result, setResult] = useState<ProcessCsvResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelected = useCallback((selected: File) => {
    setFile(selected);
    setError(null);
    setResult(null);

    Papa.parse<RawCsvRow>(selected, {
      header: true,
      skipEmptyLines: "greedy",
      complete: (res) => {
        const rows = res.data.filter((row) =>
          Object.values(row).some((v) => v !== null && v !== undefined && String(v).trim() !== "")
        );
        setPreviewHeaders(res.meta.fields ?? []);
        setPreviewRows(rows.slice(0, 50));
        setTotalRowCount(rows.length);
        setStage("previewing");
      },
      error: (err) => {
        setError(`Could not parse CSV: ${err.message}`);
      },
    });
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!file) return;
    setStage("processing");
    setError(null);
    try {
      const response = await processCsvFile(file);
      setResult(response);
      setStage("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while processing the CSV.");
      setStage("previewing");
    }
  }, [file]);

  const handleReset = useCallback(() => {
    setStage("idle");
    setFile(null);
    setPreviewHeaders([]);
    setPreviewRows([]);
    setResult(null);
    setError(null);
  }, []);

  const successRate = useMemo(() => {
    if (!result || result.totalRowsInFile === 0) return null;
    return Math.round((result.totalImported / result.totalRowsInFile) * 100);
  }, [result]);

  const processingTimeLabel = useMemo(() => {
    if (!result) return null;
    const seconds = result.processingTimeMs / 1000;
    return seconds < 60 ? `${seconds.toFixed(1)}s` : `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  }, [result]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      <header className="border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold" style={{ color: "var(--ink)" }}>
              GrowEasy <span style={{ color: "var(--primary)" }}>CSV Importer</span>
            </h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--ink-muted)" }}>
              Upload any lead export. The AI figures out the mapping.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-8">
          {stage === "idle" && (
            <>
              <div className="hidden sm:block">
                <MappingMotif />
              </div>
              <FileDropzone onFileSelected={handleFileSelected} />
            </>
          )}

          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
              style={{ borderColor: "var(--danger)", background: "var(--danger-bg)", color: "var(--danger)" }}
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {(stage === "previewing" || stage === "processing") && file && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold" style={{ color: "var(--ink)" }}>
                    Preview
                  </h2>
                  <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                    {file.name} — {totalRowCount} row{totalRowCount === 1 ? "" : "s"} detected
                    {previewRows.length < totalRowCount ? ` (showing first ${previewRows.length})` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={stage === "processing"}
                    className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                  >
                    <RotateCcw size={14} /> Choose another file
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={stage === "processing"}
                    className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg text-white hover:cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                    style={{ background: "var(--primary)" }}
                  >
                    {stage === "processing" ? (
                      <>
                        <Loader2 size={15} className="animate-spin" /> Mapping with AI…
                      </>
                    ) : (
                      "Confirm import"
                    )}
                  </button>
                </div>
              </div>
              <PreviewTable headers={previewHeaders} rows={previewRows} />
            </section>
          )}

          {stage === "done" && result && (
            <section className="flex flex-col gap-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="font-display text-lg font-semibold" style={{ color: "var(--ink)" }}>
                  Import results
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border hover:cursor-pointer"
                  style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                >
                  <RotateCcw size={14} /> Import another file
                </button>
              </div>

              <div className="flex flex-wrap gap-4">
                <StatCard label="Total rows in file" value={result.totalRowsInFile} />
                <StatCard label="Imported" value={result.totalImported} tone="success" />
                <StatCard label="Skipped" value={result.totalSkipped} tone={result.totalSkipped > 0 ? "danger" : "default"} />
                {successRate !== null && <StatCard label="Success rate %" value={successRate} />}
                {processingTimeLabel !== null && <StatCard label="Time taken" value={processingTimeLabel} />}
              </div>

              <ResultsTable records={result.records} />
              <SkippedList skipped={result.skipped} />
            </section>
          )}
        </div>
      </main>

      <footer className="border-t py-4" style={{ borderColor: "var(--border)" }}>
        <p className="text-center text-xs" style={{ color: "var(--ink-muted)" }}>
          Built for the GrowEasy Software Developer assignment
        </p>
      </footer>
    </div>
  );
}
