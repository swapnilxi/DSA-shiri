"use client";

export interface XpToastProps {
  xp: number;
  level: number;
}

export function XpToast({ xp, level }: XpToastProps) {
  return (
    <div className="fixed top-5 right-5 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="bg-surface-1/95 backdrop-blur-2xl border border-white/[0.12] rounded-2xl px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)] flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FFD60A] to-[#FF9500] flex items-center justify-center text-lg shadow-sm">
          ✨
        </div>
        <div>
          <p className="text-white font-bold text-xs">+{xp} XP Earned</p>
          <p className="text-[#FFD60A] text-[11px] font-medium">
            Level {level} Mastered
          </p>
        </div>
      </div>
    </div>
  );
}
