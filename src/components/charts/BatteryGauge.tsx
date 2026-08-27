'use client';

import React from 'react';
import { Battery, Zap } from 'lucide-react';

interface BatteryGaugeProps {
  voltageV: number;
  percentEstimate: number;
}

export function BatteryGauge({ voltageV, percentEstimate }: BatteryGaugeProps) {
  const percent = Math.max(0, Math.min(100, percentEstimate));

  const getColor = () => {
    if (percent > 60) return { bar: 'bg-emerald-400', text: 'text-emerald-400', glow: 'shadow-[0_0_12px_rgba(52,211,153,0.4)]' };
    if (percent > 25) return { bar: 'bg-amber-400', text: 'text-amber-400', glow: 'shadow-[0_0_12px_rgba(251,191,36,0.4)]' };
    return { bar: 'bg-rose-500', text: 'text-rose-400', glow: 'shadow-[0_0_12px_rgba(239,68,68,0.5)]' };
  };

  const style = getColor();

  return (
    <div className="flex flex-col gap-2 p-4 bg-[var(--sys-bg-secondary)] rounded-2xl border border-[var(--sys-border)] transition-colors duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Battery className="w-4 h-4 text-sky-400" />
          <span>3S Li-Ion Power Pack</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
          <Zap className="w-3 h-3 text-amber-400" />
          <span>{voltageV.toFixed(2)} V</span>
        </div>
      </div>

      {/* Battery Level Bar */}
      <div className="relative w-full h-4 bg-slate-900/80 rounded-full overflow-hidden p-0.5 border border-slate-700/50">
        <div
          className={`h-full rounded-full transition-all duration-500 ${style.bar} ${style.glow}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-slate-400">Cutoff: 9.0V | Max: 12.6V</span>
        <span className={`font-bold ${style.text}`}>{percent}% SOC</span>
      </div>
    </div>
  );
}
