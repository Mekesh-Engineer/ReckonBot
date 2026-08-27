"use client";

import React, { useState, useCallback, useEffect } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Octagon,
  Volume2,
  VolumeX,
  Lightbulb,
  Sliders,
  ShieldAlert,
  Gauge,
  Zap,
  Rotate3d,
  Maximize2,
  Compass,
} from "lucide-react";
import type { ControlCommand } from "@/shared/types";

interface PubgMobileControllerProps {
  onCommand: (command: ControlCommand, pwm?: number) => void;
  activePwm: number;
  onPwmChange: (pwm: number) => void;
  isQuietZone: boolean;
  lightState: boolean;
  onToggleLight: () => void;
  speedKmh?: number;
  batterySoc?: number;
  ultrasonicCm?: number;
  isAutoBrakeActive?: boolean;
}

export function PubgMobileController({
  onCommand,
  activePwm,
  onPwmChange,
  isQuietZone,
  lightState,
  onToggleLight,
  speedKmh = 0,
  batterySoc = 85,
  ultrasonicCm = 999,
  isAutoBrakeActive = false,
}: PubgMobileControllerProps) {
  const [activeButton, setActiveButton] = useState<string | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);

  // Detect orientation
  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window !== "undefined") {
        setIsPortrait(window.innerHeight > window.innerWidth);
      }
    };
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  const triggerHaptic = () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(20);
    }
  };

  const startCommand = useCallback(
    (cmd: ControlCommand, buttonKey: string, pwmOverride?: number) => {
      triggerHaptic();
      setActiveButton(buttonKey);
      onCommand(cmd, pwmOverride ?? activePwm);
    },
    [onCommand, activePwm],
  );

  const stopCommand = useCallback(
    (buttonKey: string) => {
      setActiveButton((prev) => {
        if (prev === buttonKey) {
          onCommand("STOP", 0);
          return null;
        }
        return prev;
      });
    },
    [onCommand],
  );

  const createTouchHandlers = (
    cmd: ControlCommand,
    key: string,
    pwm?: number,
  ) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      startCommand(cmd, key, pwm);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      stopCommand(key);
    },
    onTouchCancel: (e: React.TouchEvent) => {
      e.preventDefault();
      stopCommand(key);
    },
    onMouseDown: (e: React.MouseEvent) => {
      e.preventDefault();
      startCommand(cmd, key, pwm);
    },
    onMouseUp: (e: React.MouseEvent) => {
      e.preventDefault();
      stopCommand(key);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      e.preventDefault();
      stopCommand(key);
    },
  });

  const requestFullscreenLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      // @ts-ignore - Screen Orientation API
      if (screen.orientation && screen.orientation.lock) {
        // @ts-ignore
        await screen.orientation.lock("landscape");
      }
    } catch {
      // Screen lock orientation might be restricted by browser
    }
  };

  return (
    <div className="relative w-full h-[calc(100dvh-4.5rem)] min-h-[340px] max-h-[100dvh] flex flex-col justify-between p-2 sm:p-4 select-none touch-none bg-gradient-to-b from-[#060a14] via-[#04060c] to-[#020306] rounded-3xl border border-slate-800 shadow-2xl overflow-hidden font-sans">
      {/* ── Portrait Mode Helper Overlay ── */}
      {isPortrait && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center p-6 bg-black/95 text-center">
          <Rotate3d className="w-14 h-14 text-sky-400 animate-spin mb-4 duration-3000" />
          <h3 className="text-base font-bold text-white font-mono uppercase tracking-wider mb-2">
            Rotate Device to Landscape
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mb-5 leading-relaxed">
            The dual-thumb vehicle control cockpit is designed specifically for landscape orientation.
          </p>
          <button
            type="button"
            onClick={requestFullscreenLandscape}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-mono font-bold text-xs shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
            <span>SWITCH TO LANDSCAPE</span>
          </button>
        </div>
      )}

      {/* ── Top Telemetry HUD ── */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-2xl bg-[#0b1222] border border-slate-800 font-mono text-xs shadow-md">
        {/* Speedometer */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-400 flex items-center justify-center font-bold">
            <Gauge className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[8px] text-slate-400 uppercase tracking-widest">SPEED</div>
            <div className="text-xs font-black text-white leading-none">
              {speedKmh.toFixed(1)} <span className="text-[9px] text-sky-400 font-bold">KM/H</span>
            </div>
          </div>
        </div>

        {/* Hazard / Sonar Alert */}
        <div className="flex items-center gap-2">
          <div
            className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold flex items-center gap-1.5 transition-colors ${
              isAutoBrakeActive || ultrasonicCm < 20
                ? "bg-rose-500/25 border-rose-500 text-rose-300 animate-pulse"
                : "bg-slate-900 border-slate-700 text-slate-300"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              SONAR: {ultrasonicCm < 900 ? `${ultrasonicCm}cm` : "CLEAR"}
            </span>
          </div>
        </div>

        {/* Battery */}
        <div className="flex items-center gap-2 text-right">
          <div>
            <div className="text-[8px] text-slate-400 uppercase tracking-widest">BATTERY</div>
            <div className="text-xs font-black text-emerald-400 leading-none">
              {batterySoc}%
            </div>
          </div>
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center font-bold">
            <Zap className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* ── Auxiliary Controls & PWM Throttle ── */}
      <div className="flex items-center justify-between gap-3 px-3 py-1.5 bg-slate-950 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          {/* Headlights Toggle */}
          <button
            type="button"
            onClick={onToggleLight}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all active:scale-95 cursor-pointer ${
              lightState
                ? "bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
            title="Toggle Headlights"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="text-[10px]">LIGHTS</span>
          </button>

          {/* Horn Trigger */}
          <button
            type="button"
            {...createTouchHandlers("HORN_TRIGGER", "HORN")}
            disabled={isQuietZone}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all active:scale-95 cursor-pointer ${
              isQuietZone
                ? "bg-amber-950/40 border-amber-600/40 text-amber-400/60 opacity-60 cursor-not-allowed"
                : activeButton === "HORN"
                  ? "bg-amber-400 border-amber-300 text-slate-950 shadow-[0_0_15px_rgba(251,191,36,0.6)] scale-95"
                  : "bg-slate-900 border-slate-800 text-amber-300 hover:text-amber-200"
            }`}
            title="Sound Horn"
          >
            {isQuietZone ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span className="text-[10px]">{isQuietZone ? "MUTED" : "HORN"}</span>
          </button>
        </div>

        {/* Throttle Slider */}
        <div className="flex items-center gap-2 flex-1 max-w-[220px]">
          <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <input
            type="range"
            min="60"
            max="255"
            value={activePwm}
            onChange={(e) => onPwmChange(Number(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
          />
          <span className="text-[11px] font-mono font-black text-sky-400 w-8 text-right shrink-0">
            {activePwm}
          </span>
        </div>
      </div>

      {/* ── PUBG Mobile Dual-Thumb Vehicle Cockpit ── */}
      <div className="flex items-center justify-between gap-2 px-2 py-2 flex-1 min-h-0">
        {/* LEFT CLUSTER: Steering Pedals & Pivot Controls */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">
            STEER / PIVOT
          </span>

          <div className="grid grid-cols-2 gap-2.5 w-44 sm:w-48 h-32 sm:h-36">
            {/* Pivot Left */}
            <button
              type="button"
              {...createTouchHandlers("PIVOT_LEFT", "PIVOT_L")}
              className={`flex flex-col items-center justify-center rounded-2xl border transition-all active:scale-90 ${
                activeButton === "PIVOT_L"
                  ? "bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.8)] scale-95"
                  : "bg-[#0c1424]/90 border-slate-700/80 text-sky-400 shadow-md"
              }`}
            >
              <RotateCcw className="w-5 h-5 mb-0.5" />
              <span className="text-[9px] font-mono font-bold">PIVOT L</span>
            </button>

            {/* Pivot Right */}
            <button
              type="button"
              {...createTouchHandlers("PIVOT_RIGHT", "PIVOT_R")}
              className={`flex flex-col items-center justify-center rounded-2xl border transition-all active:scale-90 ${
                activeButton === "PIVOT_R"
                  ? "bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.8)] scale-95"
                  : "bg-[#0c1424]/90 border-slate-700/80 text-sky-400 shadow-md"
              }`}
            >
              <RotateCw className="w-5 h-5 mb-0.5" />
              <span className="text-[9px] font-mono font-bold">PIVOT R</span>
            </button>

            {/* Steer Left */}
            <button
              type="button"
              {...createTouchHandlers("LEFT", "STEER_L")}
              className={`flex flex-col items-center justify-center rounded-2xl border transition-all active:scale-90 ${
                activeButton === "STEER_L"
                  ? "bg-blue-600 border-blue-300 text-white shadow-[0_0_25px_rgba(37,99,235,0.9)] scale-95"
                  : "bg-slate-900/90 border-slate-700 text-white shadow-lg"
              }`}
            >
              <ArrowLeft className="w-6 h-6" />
              <span className="text-[10px] font-mono font-bold tracking-wider">LEFT</span>
            </button>

            {/* Steer Right */}
            <button
              type="button"
              {...createTouchHandlers("RIGHT", "STEER_R")}
              className={`flex flex-col items-center justify-center rounded-2xl border transition-all active:scale-90 ${
                activeButton === "STEER_R"
                  ? "bg-blue-600 border-blue-300 text-white shadow-[0_0_25px_rgba(37,99,235,0.9)] scale-95"
                  : "bg-slate-900/90 border-slate-700 text-white shadow-lg"
              }`}
            >
              <ArrowRight className="w-6 h-6" />
              <span className="text-[10px] font-mono font-bold tracking-wider">RIGHT</span>
            </button>
          </div>
        </div>

        {/* CENTER: Emergency Handbrake E-STOP Button */}
        <div className="flex flex-col items-center justify-center px-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onCommand("STOP", 0);
            }}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-600 to-red-800 text-white font-mono font-black border-2 border-rose-400 shadow-[0_0_25px_rgba(239,68,68,0.6)] active:scale-90 transition-transform cursor-pointer"
            title="Emergency Motor Cutoff"
          >
            <Octagon className="w-6 h-6 sm:w-7 sm:h-7 mb-0.5 fill-current animate-pulse" />
            <span className="text-[9px] sm:text-[10px] tracking-widest">E-STOP</span>
          </button>
        </div>

        {/* RIGHT CLUSTER: Forward Drive Gas Pedal & Reverse Brake Pedal */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">
            DRIVE / REVERSE
          </span>

          <div className="flex flex-col gap-2.5 w-36 sm:w-40 h-32 sm:h-36">
            {/* Drive / Accelerate (Gas Pedal) */}
            <button
              type="button"
              {...createTouchHandlers("FORWARD", "GAS")}
              className={`flex-1 flex items-center justify-center gap-2 rounded-2xl border text-sm font-mono font-black transition-all active:scale-95 ${
                activeButton === "GAS"
                  ? "bg-emerald-500 border-emerald-200 text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.9)] scale-95"
                  : "bg-emerald-950/40 border-emerald-500/50 text-emerald-300 shadow-xl"
              }`}
            >
              <ArrowUp className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
              <span className="text-xs tracking-widest font-black">DRIVE</span>
            </button>

            {/* Reverse / Brake Pedal */}
            <button
              type="button"
              {...createTouchHandlers("BACKWARD", "REV")}
              className={`flex-1 flex items-center justify-center gap-2 rounded-2xl border text-sm font-mono font-black transition-all active:scale-95 ${
                activeButton === "REV"
                  ? "bg-amber-500 border-amber-200 text-slate-950 shadow-[0_0_25px_rgba(245,158,11,0.9)] scale-95"
                  : "bg-amber-950/40 border-amber-500/50 text-amber-300 shadow-xl"
              }`}
            >
              <ArrowDown className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
              <span className="text-xs tracking-widest font-black">REVERSE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
