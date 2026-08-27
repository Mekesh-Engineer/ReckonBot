'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useControlStore } from '@/store/controlStore';
import { useSystemStore } from '@/store/systemStore';
import {
  Bluetooth,
  Smartphone,
  CheckCircle2,
  Shield,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  VolumeX,
  Lightbulb,
  Sliders,
  Radio,
  Loader2,
  Terminal,
  Zap,
} from 'lucide-react';
import type { ControlCommand } from '@/shared/types';

interface BluetoothControllerHUDProps {
  lightState: boolean;
  onToggleLight: () => void;
}

export function BluetoothControllerHUD({
  lightState,
  onToggleLight,
}: BluetoothControllerHUDProps) {
  const {
    bluetoothState,
    connectBluetooth,
    disconnectBluetooth,
    dispatchCommand,
    sendBluetoothRawSpp,
    lastCommand,
    mode,
  } = useControlStore();

  const { telemetry } = useSystemStore();
  const [activePwm, setActivePwm] = useState(200);
  const [activeButton, setActiveButton] = useState<string | null>(null);

  const isQuietZone = telemetry?.geofence.isHornBlocked ?? false;
  const isRestricted = telemetry?.geofence.insideRestrictedZone ?? false;

  const handleCommandPress = useCallback(
    async (cmd: ControlCommand, key: string, pwmOverride?: number) => {
      setActiveButton(key);
      await dispatchCommand(cmd, pwmOverride ?? activePwm, 'BLUETOOTH');
    },
    [dispatchCommand, activePwm]
  );

  const handleCommandRelease = useCallback(
    async (key: string) => {
      if (activeButton === key) {
        setActiveButton(null);
        await dispatchCommand('STOP', 0, 'BLUETOOTH');
      }
    },
    [activeButton, dispatchCommand]
  );

  // Global Keyboard teleoperation listener for Manual mode
  useEffect(() => {
    if (mode !== 'MANUAL') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      switch (key) {
        case 'w':
        case 'arrowup':
          e.preventDefault();
          handleCommandPress('FORWARD', 'FWD');
          break;
        case 's':
        case 'arrowdown':
          e.preventDefault();
          handleCommandPress('BACKWARD', 'REV');
          break;
        case 'a':
        case 'arrowleft':
          e.preventDefault();
          handleCommandPress('LEFT', 'LEFT');
          break;
        case 'd':
        case 'arrowright':
          e.preventDefault();
          handleCommandPress('RIGHT', 'RIGHT');
          break;
        case 'q':
          e.preventDefault();
          handleCommandPress('PIVOT_LEFT', 'PIV_L');
          break;
        case 'e':
          e.preventDefault();
          handleCommandPress('PIVOT_RIGHT', 'PIV_R');
          break;
        case ' ':
          e.preventDefault();
          dispatchCommand('STOP', 0, 'BLUETOOTH');
          break;
        case 'h':
          e.preventDefault();
          if (!isQuietZone) dispatchCommand('HORN_TRIGGER', undefined, 'BLUETOOTH');
          break;
        case '1':
          e.preventDefault();
          sendBluetoothRawSpp('1');
          break;
        case '2':
          e.preventDefault();
          sendBluetoothRawSpp('2');
          break;
        case '3':
          e.preventDefault();
          sendBluetoothRawSpp('3');
          break;
        case '4':
          e.preventDefault();
          sendBluetoothRawSpp('4');
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e'].includes(key)) {
        setActiveButton(null);
        dispatchCommand('STOP', 0, 'BLUETOOTH');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [mode, handleCommandPress, dispatchCommand, sendBluetoothRawSpp, isQuietZone]);

  const buttonProps = (cmd: ControlCommand, key: string, pwm?: number) => ({
    onMouseDown: () => handleCommandPress(cmd, key, pwm),
    onMouseUp: () => handleCommandRelease(key),
    onMouseLeave: () => handleCommandRelease(key),
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      handleCommandPress(cmd, key, pwm);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      handleCommandRelease(key);
    },
    onTouchCancel: (e: React.TouchEvent) => {
      e.preventDefault();
      handleCommandRelease(key);
    },
  });

  return (
    <div className="flex flex-col gap-4">
      {/* ── Card 1: Bluetooth Connection & SPP Link ── */}
      <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Bluetooth className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
                Bluetooth Controller
              </h2>
              <p className="text-[11px] text-[var(--sys-text-secondary)]">
                SPP Classic / BLE Protocol Matrix
              </p>
            </div>
          </div>

          {/* Web Bluetooth Pair / Status Button */}
          {bluetoothState.isConnected ? (
            <button
              type="button"
              onClick={disconnectBluetooth}
              className="px-2.5 py-1 rounded-full font-mono text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center gap-1 cursor-pointer hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40 transition-all"
            >
              <CheckCircle2 className="w-3 h-3" /> CONNECTED (DISCONNECT)
            </button>
          ) : (
            <button
              type="button"
              onClick={connectBluetooth}
              disabled={bluetoothState.isScanning}
              className="px-3 py-1.5 rounded-xl font-mono text-[10px] font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
            >
              {bluetoothState.isScanning ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" /> SCANNING...
                </>
              ) : (
                <>
                  <Radio className="w-3 h-3" /> PAIR WEB BLUETOOTH
                </>
              )}
            </button>
          )}
        </div>

        {/* Device Broadcast Tag & App Pairing */}
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] font-mono text-xs">
          <div className="flex items-center gap-2 text-[var(--sys-text-secondary)]">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>BROADCAST NAME:</span>
          </div>
          <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
            ReckonBot-BT
          </span>
        </div>

        <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
          Supports native Bluetooth SPP via the{' '}
          <strong className="text-[var(--sys-text-primary)]">
            BT Car Controller-Arduino/ESP
          </strong>{' '}
          app or Web Bluetooth browser link. Transmits 1Hz battery and speed telemetry.
        </p>

        {/* Live SPP Terminal Indicator */}
        <div className="p-2.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between font-mono text-[11px]">
          <div className="flex items-center gap-1.5 text-[var(--sys-text-secondary)]">
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            <span>LAST SPP BYTE:</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--sys-text-secondary)]">TX:</span>
            <strong className="text-emerald-400">{bluetoothState.lastTxSpp || '—'}</strong>
            <span className="text-[var(--sys-text-secondary)]">CMD:</span>
            <strong className="text-sky-400">{lastCommand?.cmd || 'IDLE'}</strong>
          </div>
        </div>
      </div>

      {/* ── Card 2: Interactive Virtual Bluetooth Car Controller ── */}
      <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
            Interactive D-Pad & Throttle
          </h3>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 font-bold">
            WASD ACTIVE
          </span>
        </div>

        {/* 8-Way Directional Grid Pad */}
        <div className="grid grid-cols-3 gap-2 w-full max-w-[260px] mx-auto select-none">
          {/* Row 1: Pivot Left, Forward, Pivot Right */}
          <button
            type="button"
            {...buttonProps('PIVOT_LEFT', 'PIV_L')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'PIV_L'
                ? 'bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.7)]'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-400'
            }`}
            title="Pivot Left (Q)"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">Q</span>
          </button>

          <button
            type="button"
            {...buttonProps('FORWARD', 'FWD')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'FWD'
                ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.7)] font-black'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-emerald-400 hover:border-emerald-400'
            }`}
            title="Forward (W / F)"
          >
            <ArrowUp className="w-6 h-6 stroke-[2.5]" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">W / F</span>
          </button>

          <button
            type="button"
            {...buttonProps('PIVOT_RIGHT', 'PIV_R')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'PIV_R'
                ? 'bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.7)]'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-400'
            }`}
            title="Pivot Right (E)"
          >
            <RotateCw className="w-5 h-5" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">E</span>
          </button>

          {/* Row 2: Turn Left, Center Brake / Stop, Turn Right */}
          <button
            type="button"
            {...buttonProps('LEFT', 'LEFT')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'LEFT'
                ? 'bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.7)] font-black'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-400'
            }`}
            title="Steer Left (A / L)"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">A / L</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchCommand('STOP', 0, 'BLUETOOTH')}
            className="flex flex-col items-center justify-center h-14 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-mono transition-all active:scale-95 cursor-pointer shadow-md"
            title="Brake / Center Stop (Space / S)"
          >
            <Square className="w-5 h-5 fill-current" />
            <span className="text-[9px] font-bold">STOP (S)</span>
          </button>

          <button
            type="button"
            {...buttonProps('RIGHT', 'RIGHT')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'RIGHT'
                ? 'bg-sky-500 border-sky-300 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.7)] font-black'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-400'
            }`}
            title="Steer Right (D / R)"
          >
            <ArrowRight className="w-5 h-5" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">D / R</span>
          </button>

          {/* Row 3: Backward Left Arc, Reverse, Backward Right Arc */}
          <button
            type="button"
            {...buttonProps('BACKWARD_LEFT', 'ARC_BL')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'ARC_BL'
                ? 'bg-sky-500 border-sky-300 text-slate-950'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:border-sky-400'
            }`}
            title="Backward Left Arc (I)"
          >
            <span className="text-xs font-black">↙</span>
            <span className="text-[9px] font-bold">I</span>
          </button>

          <button
            type="button"
            {...buttonProps('BACKWARD', 'REV')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'REV'
                ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.7)] font-black'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-amber-400 hover:border-amber-400'
            }`}
            title="Reverse (S / B)"
          >
            <ArrowDown className="w-6 h-6 stroke-[2.5]" />
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">S / B</span>
          </button>

          <button
            type="button"
            {...buttonProps('BACKWARD_RIGHT', 'ARC_BR')}
            className={`flex flex-col items-center justify-center h-14 rounded-2xl border font-mono transition-all active:scale-95 cursor-pointer ${
              activeButton === 'ARC_BR'
                ? 'bg-sky-500 border-sky-300 text-slate-950'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:border-sky-400'
            }`}
            title="Backward Right Arc (J)"
          >
            <span className="text-xs font-black">↘</span>
            <span className="text-[9px] font-bold">J</span>
          </button>
        </div>

        {/* PWM Speed Presets (1-4) & Slider */}
        <div className="flex flex-col gap-2 p-3 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)]">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[var(--sys-text-secondary)]">THROTTLE PWM:</span>
            <strong className="text-emerald-400 font-black">{activePwm} / 255</strong>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: '25% (1)', val: 65, spp: '1' },
              { label: '51% (2)', val: 130, spp: '2' },
              { label: '76% (3)', val: 195, spp: '3' },
              { label: '100% (4)', val: 255, spp: '4' },
            ].map((p) => (
              <button
                key={p.spp}
                type="button"
                onClick={() => {
                  setActivePwm(p.val);
                  sendBluetoothRawSpp(p.spp);
                }}
                className={`py-1.5 rounded-xl font-mono text-[10px] font-bold border transition-all cursor-pointer ${
                  activePwm === p.val
                    ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black'
                    : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 mt-1">
            <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <input
              type="range"
              min="60"
              max="255"
              value={activePwm}
              onChange={(e) => setActivePwm(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
          </div>
        </div>

        {/* Auxiliary Triggers: Headlights & Horn */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleLight}
            className={`flex items-center justify-center gap-2 py-2 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer ${
              lightState
                ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>{lightState ? 'LIGHTS ON (U)' : 'LIGHTS OFF (u)'}</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchCommand('HORN_TRIGGER', undefined, 'BLUETOOTH')}
            disabled={isQuietZone}
            className={`flex items-center justify-center gap-2 py-2 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer ${
              isQuietZone
                ? 'bg-amber-950/40 border-amber-600/40 text-amber-400/50 cursor-not-allowed'
                : 'bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-sky-400 hover:border-sky-400'
            }`}
          >
            {isQuietZone ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isQuietZone ? 'MUTED' : 'HORN (Y)'}</span>
          </button>
        </div>

        {/* Safety Safeguards */}
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono flex items-center gap-2">
          <Shield className="w-4 h-4 shrink-0" />
          <span>1200ms Dead-Man Watchdog + Sonar Auto-Brake Active</span>
        </div>
      </div>
    </div>
  );
}
