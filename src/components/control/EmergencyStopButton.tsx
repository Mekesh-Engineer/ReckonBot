'use client';

import React from 'react';
import { Octagon } from 'lucide-react';

interface EmergencyStopButtonProps {
  onStop: () => void;
  disabled?: boolean;
}

/**
 * Large pulsing emergency stop button.
 * Triggers an immediate STOP command to all motors.
 */
export function EmergencyStopButton({ onStop, disabled = false }: EmergencyStopButtonProps) {
  const [isPressed, setIsPressed] = React.useState(false);

  const handleClick = () => {
    if (disabled) return;
    setIsPressed(true);
    onStop();
    setTimeout(() => setIsPressed(false), 300);
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`
        relative w-20 h-20 rounded-full flex items-center justify-center
        transition-all duration-200 select-none cursor-pointer
        ${isPressed ? 'scale-90' : 'hover:scale-105'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'emergency-btn'}
      `}
      style={{
        background: 'var(--gradient-danger)',
        boxShadow: isPressed
          ? 'inset 0 4px 12px rgba(0,0,0,0.5)'
          : 'var(--shadow-glow-red)',
      }}
      aria-label="Emergency Stop"
    >
      {/* Outer pulse ring */}
      {!disabled && (
        <span
          className="absolute inset-0 rounded-full animate-pulse-ring"
          style={{ background: 'var(--sys-error)', opacity: 0.3 }}
        />
      )}

      <div className="flex flex-col items-center gap-0.5 z-10">
        <Octagon className="w-6 h-6 text-white" strokeWidth={2.5} />
        <span className="text-[9px] font-bold uppercase tracking-wider text-white/90">
          STOP
        </span>
      </div>
    </button>
  );
}
