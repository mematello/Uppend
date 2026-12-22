"use client";

import { useState } from "react";
import { clearDb } from "../lib/local/db";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./ui/ConfirmDialog";

export function ClearLocalDataButton() {
  const [isClearing, setIsClearing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleClear = () => {
    setShowConfirm(true);
  };

  const executeClear = async () => {
    setError('');
    try {
      setIsClearing(true);
      await clearDb();
      // Force reload to reset state
      window.location.reload();
    } catch (err) {
      console.error("Failed to clear local data:", err);
      setError("Failed to clear local data. Check console for details.");
      setIsClearing(false);
    }
  };

  return (
    <div className="flex flex-col">
      <button
        onClick={handleClear}
        disabled={isClearing}
        className="inline-flex w-full items-center justify-center gap-2 px-4 min-h-[44px] rounded-ledger border border-red-700 dark:border-red-500 bg-transparent text-sm font-medium text-red-700 dark:text-red-400 hover:bg-row-hover focus-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        {isClearing ? "Clearing..." : "Clear Local Data"}
      </button>
      {error && <p role="status" className="text-sm mt-2 text-red-700 dark:text-red-400">{error}</p>}
      <ConfirmDialog
        open={showConfirm}
        eyebrow="Clear local data"
        message="Are you sure you want to permanently delete all local applications and archives? This action cannot be undone."
        confirmLabel="Clear local data"
        destructive
        onConfirm={() => { setShowConfirm(false); executeClear(); }}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
}
