"use client";

import { useState } from "react";

export function InfoTip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-flex items-center ml-1.5 align-middle">
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        className="w-4 h-4 rounded-full bg-surface-3 text-text-secondary text-[10px] font-bold leading-none flex items-center justify-center hover:bg-surface-3 hover:text-white"
        aria-label="More info"
      >
        i
      </button>
      {show && (
        <span className="absolute left-5 top-0 z-50 w-64 bg-surface-2 border border-border-strong rounded-xl p-3 text-xs text-text-primary leading-relaxed shadow-xl">
          {text}
        </span>
      )}
    </span>
  );
}
