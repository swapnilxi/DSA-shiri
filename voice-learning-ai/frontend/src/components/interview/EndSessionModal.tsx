"use client";

import { AppDialog } from "@/components/ui/AppDialog";

export interface EndSessionModalProps {
  onClose: () => void;
  onViewReport: () => void;
}

export function EndSessionModal({ onClose, onViewReport }: EndSessionModalProps) {
  return (
    <AppDialog titleId="end-interview-title" onClose={onClose}>
      <h2 id="end-interview-title" className="text-xl font-semibold">End interview?</h2>
      <p className="my-3 text-text-secondary">You can review the answers you’ve submitted in your session report.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="app-control rounded-xl bg-surface-2 px-4 font-medium">
          Keep practicing
        </button>
        <button type="button" onClick={onViewReport} className="app-control rounded-xl bg-status-error/10 px-4 font-semibold text-status-error">
          End and view report
        </button>
      </div>
    </AppDialog>
  );
}
