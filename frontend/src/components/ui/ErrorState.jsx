import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-[#FF5263]/35 bg-[#FF5263]/5 px-6 py-10 text-center"
    >
      <AlertTriangle className="mb-2.5 h-6 w-6 text-[#FF5263]" />
      <h3 className="text-sm font-bold text-[#F5F7FA]">{title}</h3>
      {message && <p className="mt-1 max-w-md text-xs text-[#98A3B3]">{message}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#1B2635] px-3.5 py-1.5 text-xs font-semibold text-[#F5F7FA] hover:border-[#B6F23A]/50 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      )}
    </div>
  );
}
