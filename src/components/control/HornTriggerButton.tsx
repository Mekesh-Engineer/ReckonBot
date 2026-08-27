'use client';

import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface HornTriggerButtonProps {
  onTrigger: (active: boolean) => void;
  isQuietZone?: boolean;
  disabled?: boolean;
}

export function HornTriggerButton({
  onTrigger,
  isQuietZone = false,
  disabled = false,
}: HornTriggerButtonProps) {
  const [isActive, setIsActive] = useState(false);

  const handleStart = () => {
    if (disabled || isQuietZone) return;
    setIsActive(true);
    onTrigger(true);
  };

  const handleEnd = () => {
    if (disabled || isQuietZone) return;
    setIsActive(false);
    onTrigger(false);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        onMouseDown={handleStart}
        onMouseUp={handleEnd}
        onTouchStart={handleStart}
        onTouchEnd={handleEnd}
        disabled={disabled || isQuietZone}
        className={`
          relative w-16 h-16 rounded-2xl flex flex-col items-center justify-center transition-all duration-150 select-none
          border shadow-lg
          ${
            isQuietZone
              ? 'bg-amber-950/40 border-amber-600/40 text-amber-400 opacity-60 cursor-not-allowed'
              : isActive
              ? 'bg-amber-500 border-amber-300 text-slate-950 scale-95 shadow-[0_0_20px_rgba(251,191,36,0.6)]'
              : 'bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:text-amber-400 hover:border-amber-400/40'
          }
        `}
        title={isQuietZone ? 'Horn Suppressed (Restricted Quiet Zone)' : 'Push to Sound Acoustic Alert (H)'}
      >
        {isQuietZone ? (
          <VolumeX className="w-6 h-6" />
        ) : (
          <Volume2 className="w-6 h-6" />
        )}
        <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5 font-mono">
          {isQuietZone ? 'MUTED' : 'HORN'}
        </span>
      </button>

      {isQuietZone && (
        <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">
          Quiet Zone
        </span>
      )}
    </div>
  );
}
