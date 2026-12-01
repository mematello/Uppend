import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Dialog from './ui/Dialog';
import { Button } from './ui/Button';
interface UnsavedChangesModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function UnsavedChangesModal({ isOpen, onConfirm, onCancel }: UnsavedChangesModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <Dialog
      labelId="unsaved-dialog-label"
      eyebrow="Unsaved changes"
      heading="Leave this page?"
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
            Stay on page
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] px-4 rounded-ledger bg-red-700 dark:bg-red-800 text-white font-medium hover:opacity-90 transition-opacity focus-ink"
          >
            Leave page
          </button>
        </>
      }
    >
      <p className="text-sm text-muted-ink">
        You have unsaved changes. Are you sure you want to leave this page? Your edits will be lost.
      </p>
    </Dialog>
  );

  return createPortal(modalContent, document.body);
}
