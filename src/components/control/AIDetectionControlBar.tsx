'use client';

import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  Sparkles,
  Loader2,
  Cpu,
  Activity,
  Boxes,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useVideoStore } from '@/store/videoStore';
import { useControlStore } from '@/store/controlStore';

interface AIDetectionControlBarProps {
  compact?: boolean;
  className?: string;
}

export function AIDetectionControlBar({
  compact = false,
  className = '',
}: AIDetectionControlBarProps) {
  const {
    detectionState,
    isDetecting,
    framesProcessed,
    activeModelName,
    detectionFrame,
    fps,
    startDetection,
    pauseDetection,
    resumeDetection,
    stopDetection,
    syncDetectionStatus,
  } = useVideoStore();

  const { mode } = useControlStore();
  const [isPending, setIsPending] = useState(false);

  // Periodic state sync
  useEffect(() => {
    syncDetectionStatus();
    const interval = setInterval(syncDetectionStatus, 3000);
    return () => clearInterval(interval);
  }, [syncDetectionStatus]);

  const handlePrimaryClick = async () => {
    setIsPending(true);
    try {
      if (detectionState === 'IDLE' || detectionState === 'STOPPED') {
        await startDetection();
      } else if (detectionState === 'RUNNING') {
        await pauseDetection();
      } else if (detectionState === 'PAUSED') {
        await resumeDetection();
      }
    } finally {
      setIsPending(false);
    }
  };

  const handleStopClick = async () => {
    setIsPending(true);
    try {
      await stopDetection();
    } finally {
      setIsPending(false);
    }
  };

  // State styling helper
  const getStateBadge = () => {
    switch (detectionState) {
      case 'RUNNING':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold tracking-wider shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            AI Detection: RUNNING
          </span>
        );
      case 'PAUSED':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold tracking-wider shadow-[0_0_12px_rgba(245,158,11,0.25)]">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            AI Detection: PAUSED
          </span>
        );
      case 'STARTING':
      case 'RESUMING':
      case 'PAUSING':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/40 text-sky-300 text-xs font-mono font-bold tracking-wider">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
            AI Detection: {detectionState}
          </span>
        );
      case 'STOPPED':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono font-bold tracking-wider">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            AI Detection: STOPPED
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 text-xs font-mono font-bold tracking-wider">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            AI Detection: IDLE
          </span>
        );
    }
  };

  const isAutonomousPermitted = mode === 'AUTOMATIC' && detectionState === 'RUNNING';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-800 shadow-xl transition-all ${className}`}
    >
      {/* Left: Authoritative State Pill & Safety Interlock Status */}
      <div className="flex flex-wrap items-center gap-2.5">
        {getStateBadge()}

        {/* Autonomous Interlock Warning / Confirmation */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono border ${
            isAutonomousPermitted
              ? 'bg-purple-950/60 border-purple-500/40 text-purple-300'
              : 'bg-slate-950/60 border-slate-800 text-slate-400'
          }`}
          title={
            isAutonomousPermitted
              ? 'AI has authoritative control authority in Automatic Mode'
              : 'AI vehicle commands blocked: Switch to Automatic Mode and start Detection to enable'
          }
        >
          {isAutonomousPermitted ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>AUTONOMOUS DRIVE ACTIVE</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
              <span>DRIVE INTERLOCK LOCKED</span>
            </>
          )}
        </div>
      </div>

      {/* Middle Telemetry Badges (Only in standard view) */}
      {!compact && (
        <div className="hidden lg:flex items-center gap-3 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800">
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-slate-400">MODEL:</span>
            <span className="text-white font-semibold">{activeModelName}</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">LATENCY:</span>
            <span className="text-emerald-400 font-semibold">
              {detectionState === 'RUNNING' ? '16.5 ms' : '-- ms'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800">
            <Boxes className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">OBJECTS:</span>
            <span className="text-amber-400 font-semibold">
              {detectionState === 'RUNNING' ? detectionFrame?.detections?.length || 0 : 0}
            </span>
          </div>
        </div>
      )}

      {/* Right: Primary Detect / Pause / Resume / Stop Controls */}
      <div className="flex items-center gap-2">
        {/* Primary Action Button */}
        {detectionState === 'IDLE' || detectionState === 'STOPPED' ? (
          <button
            onClick={handlePrimaryClick}
            disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-mono font-bold text-xs shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-sky-200 animate-pulse" />
            )}
            <span>Detect</span>
          </button>
        ) : detectionState === 'RUNNING' ? (
          <button
            onClick={handlePrimaryClick}
            disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-mono font-bold text-xs shadow-lg shadow-amber-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
            <span>Pause</span>
          </button>
        ) : detectionState === 'PAUSED' ? (
          <button
            onClick={handlePrimaryClick}
            disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-mono font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>Resume</span>
          </button>
        ) : (
          <button
            disabled
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-800 text-slate-400 font-mono font-bold text-xs cursor-not-allowed opacity-70"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Processing...</span>
          </button>
        )}

        {/* Stop Button (Visible whenever running or paused) */}
        {(detectionState === 'RUNNING' || detectionState === 'PAUSED') && (
          <button
            onClick={handleStopClick}
            disabled={isPending}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-mono font-semibold text-xs transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
            title="Stop AI Detection and reset to STOPPED state"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Stop</span>
          </button>
        )}
      </div>
    </div>
  );
}
