'use client';

import React from 'react';
import { useControlStore } from '@/store/controlStore';
import {
  Bot,
  Bluetooth,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Lock,
  Octagon,
  Sparkles,
} from 'lucide-react';

export function ControlModeSelector() {
  const {
    mode,
    activeController,
    isSwitchingMode,
    setMode,
    emergencyStop,
    arbitrationError,
    clearArbitrationError,
  } = useControlStore();

  const handleModeChange = async (targetMode: 'AUTOMATIC' | 'MANUAL') => {
    if (mode === targetMode || isSwitchingMode) return;
    await setMode(targetMode, 'Operator switched mode in control cockpit');
  };

  return (
    <div className="flex flex-col gap-2.5 w-full">
      {/* ── Arbitration Error Notification ── */}
      {arbitrationError && (
        <div className="flex items-center justify-between p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
            <span>{arbitrationError}</span>
          </div>
          <button
            type="button"
            onClick={clearArbitrationError}
            className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[10px] font-bold cursor-pointer transition-colors"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* ── Authoritative Mode Control Bar ── */}
      <div className="p-3 sm:p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Left: Mode Title & Active Arbiter Indicator */}
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-2xl border transition-all duration-300 ${
              mode === 'AUTOMATIC'
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.25)]'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
            }`}
          >
            {mode === 'AUTOMATIC' ? (
              <Bot className="w-5 h-5 animate-pulse" />
            ) : (
              <Bluetooth className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider">
                AUTHORITATIVE CONTROL MODE
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black border flex items-center gap-1 ${
                  mode === 'AUTOMATIC'
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                }`}
              >
                {isSwitchingMode ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" /> SWITCHING...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    {activeController === 'AI_AUTOPILOT' ? 'AI AUTOPILOT ACTIVE' : 'BT CONTROLLER ACTIVE'}
                  </>
                )}
              </span>
            </div>
            <p className="text-[11px] text-[var(--sys-text-secondary)] mt-0.5">
              {mode === 'AUTOMATIC'
                ? 'AI Engine commands drive kinematics with computer vision obstacle avoidance.'
                : 'Manual Bluetooth SPP car controller app holding exclusive drive authority.'}
            </p>
          </div>
        </div>

        {/* Right: Segmented Switcher & Emergency E-Stop */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Segmented Mode Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] shadow-inner">
            {/* Automatic Mode Button */}
            <button
              type="button"
              onClick={() => handleModeChange('AUTOMATIC')}
              disabled={isSwitchingMode}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer select-none ${
                mode === 'AUTOMATIC'
                  ? 'bg-sky-500 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.5)] font-black scale-100'
                  : 'text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)]'
              } ${isSwitchingMode ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AUTOMATIC (AI)</span>
            </button>

            {/* Manual Mode Button */}
            <button
              type="button"
              onClick={() => handleModeChange('MANUAL')}
              disabled={isSwitchingMode}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer select-none ${
                mode === 'MANUAL'
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.5)] font-black scale-100'
                  : 'text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)]'
              } ${isSwitchingMode ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Bluetooth className="w-3.5 h-3.5" />
              <span>MANUAL (BLUETOOTH)</span>
            </button>
          </div>

          {/* Master Emergency E-Stop Button */}
          <button
            type="button"
            onClick={() => emergencyStop('COCKPIT_HEADER_ESTOP')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-br from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700 text-white font-mono font-black text-xs border border-rose-400/80 shadow-[0_0_20px_rgba(239,68,68,0.4)] active:scale-95 transition-all cursor-pointer"
            title="Instant Master Motor Cutoff"
          >
            <Octagon className="w-4 h-4 fill-current animate-pulse" />
            <span className="hidden sm:inline">E-STOP</span>
          </button>
        </div>
      </div>
    </div>
  );
}
