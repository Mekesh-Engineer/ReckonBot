'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Square,
} from 'lucide-react';
import type { ControlCommand } from '@/shared/types';

interface VirtualDPadProps {
  onCommand: (command: ControlCommand, pwm?: number) => void;
  disabled?: boolean;
  activePwm?: number;
}

export function VirtualDPad({ onCommand, disabled = false, activePwm = 200 }: VirtualDPadProps) {
  const [activeBtn, setActiveBtn] = useState<ControlCommand | null>(null);

  const handlePress = useCallback(
    (command: ControlCommand) => {
      if (disabled) return;
      setActiveBtn(command);
      onCommand(command, activePwm);
    },
    [disabled, onCommand, activePwm]
  );

  const handleRelease = useCallback(() => {
    if (disabled) return;
    setActiveBtn(null);
    onCommand('STOP', 0);
  }, [disabled, onCommand]);

  useEffect(() => {
    const handleMouseUp = () => {
      if (activeBtn) handleRelease();
    };
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [activeBtn, handleRelease]);

  const buttonClasses = (cmd: ControlCommand) => `
    relative flex items-center justify-center rounded-2xl select-none transition-all duration-150
    border border-[var(--sys-border)] shadow-md cursor-pointer
    ${disabled ? 'opacity-30 cursor-not-allowed' : 'active:scale-95 hover:border-[var(--sys-accent)]'}
    ${activeBtn === cmd ? 'bg-sky-500/30 border-sky-400 text-sky-300' : 'bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-primary)] hover:text-white'}
  `;

  return (
    <div className="flex flex-col items-center justify-center gap-3 p-4 bg-[var(--sys-bg-secondary)] rounded-3xl border border-[var(--sys-border)] shadow-2xl transition-colors duration-300">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        8-Way Precision Drive Control
      </div>

      {/* Grid Controller */}
      <div className="grid grid-cols-3 gap-2.5 w-60 h-60">
        {/* Row 1: Pivot Left, Forward, Pivot Right */}
        <button
          className={buttonClasses('PIVOT_LEFT')}
          onMouseDown={() => handlePress('PIVOT_LEFT')}
          onTouchStart={() => handlePress('PIVOT_LEFT')}
          title="Pivot Left (Q)"
        >
          <RotateCcw className="w-6 h-6" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">Q</span>
        </button>

        <button
          className={buttonClasses('FORWARD')}
          onMouseDown={() => handlePress('FORWARD')}
          onTouchStart={() => handlePress('FORWARD')}
          title="Forward (W)"
        >
          <ArrowUp className="w-7 h-7" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">W</span>
        </button>

        <button
          className={buttonClasses('PIVOT_RIGHT')}
          onMouseDown={() => handlePress('PIVOT_RIGHT')}
          onTouchStart={() => handlePress('PIVOT_RIGHT')}
          title="Pivot Right (E)"
        >
          <RotateCw className="w-6 h-6" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">E</span>
        </button>

        {/* Row 2: Turn Left, Brake / Stop, Turn Right */}
        <button
          className={buttonClasses('LEFT')}
          onMouseDown={() => handlePress('LEFT')}
          onTouchStart={() => handlePress('LEFT')}
          title="Turn Left (A)"
        >
          <ArrowLeft className="w-7 h-7" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">A</span>
        </button>

        <button
          className={`${buttonClasses('STOP')} bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/50 hover:border-rose-400`}
          onClick={() => onCommand('STOP', 0)}
          title="Brake / Center Stop (Space)"
        >
          <Square className="w-6 h-6 fill-current" />
          <span className="absolute bottom-1 text-[9px] font-mono text-rose-300/80">STOP</span>
        </button>

        <button
          className={buttonClasses('RIGHT')}
          onMouseDown={() => handlePress('RIGHT')}
          onTouchStart={() => handlePress('RIGHT')}
          title="Turn Right (D)"
        >
          <ArrowRight className="w-7 h-7" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">D</span>
        </button>

        {/* Row 3: Empty, Backward, Empty */}
        <div className="rounded-2xl" />

        <button
          className={buttonClasses('BACKWARD')}
          onMouseDown={() => handlePress('BACKWARD')}
          onTouchStart={() => handlePress('BACKWARD')}
          title="Reverse (S)"
        >
          <ArrowDown className="w-7 h-7" />
          <span className="absolute bottom-1 text-[9px] font-mono text-slate-400">S</span>
        </button>

        <div className="rounded-2xl" />
      </div>

      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
        <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
        WASD Keyboard Binding Active
      </div>
    </div>
  );
}
