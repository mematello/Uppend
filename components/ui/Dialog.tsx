import React from 'react';

export interface DialogProps {
  labelId: string;
  eyebrow: string;
  heading?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'lg';
  visible?: boolean;
  onBackdropClick?: () => void;
  className?: string;
}

export function Dialog({
  labelId,
  eyebrow,
  heading,
  headerAction,
  children,
  footer,
  size = 'sm',
  visible = true,
  onBackdropClick,
  className = '',
}: DialogProps) {
  const sizeClasses = size === 'lg' ? 'max-w-4xl h-[85vh]' : 'max-w-md';
  const visibilityCardClasses = visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0';
  const overlayVisibilityClasses = visible ? 'opacity-100' : 'opacity-0';
  const cardClassName = `bg-card border border-hairline rounded-ledger w-full flex flex-col ${sizeClasses} transition-all duration-200 ${visibilityCardClasses} ${className}`.trim();

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 bg-scrim transition-opacity duration-200 ${overlayVisibilityClasses}`}
      onClick={onBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className={cardClassName}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-hairline">
          <span
            id={labelId}
            className="font-label text-xs uppercase tracking-wider text-muted-ink"
          >
            {eyebrow}
          </span>
          {headerAction}
        </div>
        <div className="p-5 flex-1 min-h-0">
          {heading && (
            <h3 className="font-display text-xl font-normal text-ink mb-2">
              {heading}
            </h3>
          )}
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-hairline flex flex-wrap justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dialog;
