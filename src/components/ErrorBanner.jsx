import React from 'react';
import { AlertCircle, X } from 'lucide-react';

export default function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEE2E2] dark:bg-[#450A0A] px-4 py-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#991B1B] dark:text-[#FCA5A5]" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-[#991B1B] dark:text-[#FCA5A5] hover:opacity-75 p-0.5"
          aria-label="Dismiss error"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
