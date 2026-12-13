"use client";

import { CheckCircle2, FileText, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { cn } from "@/lib/utils";
import { SubmitRow } from "../shared/submit-row";
import type { InputProps } from "../types";
import type { FileUploadProperties } from "./schema";

export function FileUploadInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string, FileUploadProperties>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const maxMb = question.properties.max_size_mb ?? 10;
  const allowed = question.properties.allowed_types ?? "pdf,png,jpg,docx";

  const handleFile = (file: File | undefined) => {
    if (!file || mode !== "live") return;
    if (file.size > maxMb * 1024 * 1024) {
      setLocalError(`File exceeds ${maxMb} MB limit.`);
      return;
    }
    setLocalError(null);
    const sizeLabel =
      file.size < 1024 * 1024
        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
        : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    onChange(`${file.name} (${sizeLabel})`);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (mode === "live") setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => mode === "live" && inputRef.current?.click()}
        role="button"
        tabIndex={mode === "live" ? 0 : -1}
        onKeyDown={(e) => {
          if (mode === "live" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all",
          dragging
            ? "scale-[1.01] border-answer bg-answer/10"
            : "border-answer/30 bg-answer/5 hover:border-answer/60 hover:bg-answer/8",
          mode !== "live" && "cursor-default opacity-80",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={onFileChange}
          disabled={mode !== "live"}
          aria-label={question.title || "Upload file"}
        />
        {value ? (
          <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-answer/30 bg-form-bg px-4 py-3 text-left shadow-xs">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-answer/15 text-answer">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-question">{value}</p>
                <p className="flex items-center gap-1 text-xs text-emerald-600">
                  <CheckCircle2 className="size-3.5" /> Ready to submit
                </p>
              </div>
            </div>
            {mode === "live" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(undefined);
                }}
                className="rounded-md p-1.5 text-question/60 transition-colors hover:bg-answer/10 hover:text-question"
                aria-label="Remove file"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-3 grid size-12 place-items-center rounded-full bg-answer/12 text-answer transition-transform group-hover:scale-105">
              <UploadCloud className="size-6" />
            </div>
            <p className="text-base font-medium text-question">
              <span className="text-answer underline underline-offset-4">Choose file</span> or drag
              and drop here
            </p>
            <p className="mt-1.5 text-xs text-question/60">
              Max size: {maxMb} MB · Accepted: {allowed}
            </p>
          </>
        )}
      </div>

      <SubmitRow
        onSubmit={onSubmit}
        error={localError ?? error}
        interactive={mode === "live"}
      />
    </div>
  );
}
