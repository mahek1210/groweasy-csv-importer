"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileSpreadsheet } from "lucide-react";

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export default function FileDropzone({ onFileSelected, disabled }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const isCsv = file.name.toLowerCase().endsWith(".csv") || file.type === "text/csv";
      if (!isCsv) {
        setError("Only .csv files are supported.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError("File is too large. Max size is 10MB.");
        return;
      }
      setError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (disabled) return;
          validateAndEmit(e.dataTransfer.files?.[0]);
        }}
        className={`group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-8 py-14 text-center transition-all cursor-pointer ${
          disabled ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"
        }`}
        style={{
          borderColor: isDragging ? "var(--accent)" : "var(--border)",
          background: isDragging ? "var(--surface-hover)" : "var(--surface)",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          disabled={disabled}
          onChange={(e) => validateAndEmit(e.target.files?.[0])}
        />
        <div
          className="flex items-center justify-center w-14 h-14 rounded-full transition-transform group-hover:scale-105"
          style={{ background: "var(--surface-hover)", color: "var(--primary)" }}
        >
          {isDragging ? <FileSpreadsheet size={26} /> : <UploadCloud size={26} />}
        </div>
        <div>
          <p className="font-display font-semibold text-base" style={{ color: "var(--ink)" }}>
            {isDragging ? "Drop it here" : "Drag & drop your CSV here"}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>
            or click to browse — Facebook exports, Google Ads, Excel sheets, anything goes
          </p>
        </div>
      </div>
      {error && (
        <p className="text-sm mt-2" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
