import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'warning',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const confirmStyle =
    tone === 'danger'
      ? 'bg-[#FF4545] text-white hover:opacity-90'
      : 'bg-[#B6F23A] text-[#080B12] hover:opacity-90';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#080B12]/80 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kb-confirm-title"
      onClick={onCancel}
    >
      <div
        className="animate-dialog-in w-full max-w-md rounded-xl border border-[#223044] bg-[#151E2B] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="kb-confirm-title" className="font-display text-lg font-bold text-[#F5F7FA]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[#98A3B3] hover:bg-[#1B2635] hover:text-[#F5F7FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {description && <p className="mt-2 text-sm text-[#98A3B3] leading-relaxed">{description}</p>}
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#223044] bg-[#101722] px-4 py-2 text-xs font-semibold text-[#F5F7FA] hover:bg-[#1B2635]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${confirmStyle}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
