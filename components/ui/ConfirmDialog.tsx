'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Dialog from './Dialog';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  eyebrow: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  eyebrow,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open || !mounted) return null;

  const modalContent = (
    <Dialog
      labelId="confirm-dialog-label"
      eyebrow={eyebrow}
      onBackdropClick={onCancel}
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            autoFocus
            className="px-4 rounded-ledger"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          {destructive ? (
            <button
              type="button"
              onClick={onConfirm}
              className="min-h-[44px] px-4 rounded-ledger bg-red-700 dark:bg-red-800 text-white font-medium hover:opacity-90 transition-opacity focus-ink"
            >
              {confirmLabel}
            </button>
          ) : (
            <Button
              variant="primary"
              type="button"
              className="px-4 rounded-ledger"
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          )}
        </>
      }
    >
      <p className="text-sm text-muted-ink whitespace-pre-line">{message}</p>
    </Dialog>
  );

  return createPortal(modalContent, document.body);
}

export default ConfirmDialog;
