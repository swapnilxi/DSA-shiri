"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function AppDialog({ titleId, onClose, children }: { titleId: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  return (
    <dialog
      className="app-dialog"
      aria-labelledby={titleId}
      ref={dialog}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="app-dialog-content">{children}</div>
    </dialog>
  );
}
