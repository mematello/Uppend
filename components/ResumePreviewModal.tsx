"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Dialog from "./ui/Dialog";
import { X } from "lucide-react";
interface ResumePreviewModalProps {
  resumeId: string | null;
  onClose: () => void;
}

export default function ResumePreviewModal({ resumeId, onClose }: ResumePreviewModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<{ signedUrl: string, isPdf: boolean, extractedText: string | null } | null>(null);

  useEffect(() => {
    if (!resumeId) return;

    const fetchPreview = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/resumes/${resumeId}/preview`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load preview");
        setData(json);
      } catch (err: unknown) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    fetchPreview();
  }, [resumeId]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  if (!resumeId) return null;

  const content = (
    <Dialog
      labelId="resume-preview-label"
      eyebrow="Resume preview"
      size="lg"
      onBackdropClick={onClose}
      headerAction={
        <button
          type="button"
          onClick={onClose}
          aria-label="Close resume preview"
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 rounded-ledger text-muted-ink hover:text-ink hover:bg-row-hover focus-ink"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      }
    >
      <div className="relative flex h-full min-h-0 flex-col">
        {loading && <div role="status" className="absolute inset-0 flex items-center justify-center text-muted-ink">Loading preview...</div>}
        {error && <div role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-red-700 dark:text-red-400">{error}</div>}
        
        {data && !loading && !error && (
          <>
            {data.isPdf ? (
              <iframe src={data.signedUrl} className="w-full h-full border-0 rounded-ledger" title="Resume preview" />
            ) : data.extractedText ? (
              <div className="w-full h-full overflow-y-auto whitespace-pre-wrap p-5 bg-paper text-ink rounded-ledger text-sm leading-relaxed border border-hairline">
                {data.extractedText}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <p className="mb-4 text-muted-ink">Preview unavailable — download the file to view it.</p>
                <a href={data.signedUrl} download className="btn-primary rounded-ledger min-h-[44px] inline-flex items-center justify-center px-4 font-medium">
                  Download Resume
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
}
