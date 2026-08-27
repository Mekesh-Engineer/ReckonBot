'use client';

import React from 'react';
import {
  ShieldAlert,
  AlertOctagon,
  CheckCircle2,
  MapPinOff,
  Radio,
} from 'lucide-react';

export type StatusBannerMode =
  | 'NORMAL'
  | 'RESTRICTED_ZONE'
  | 'EMERGENCY_BRAKE'
  | 'NO_GPS'
  | 'DISCONNECTED';

interface StatusBannerProps {
  mode: StatusBannerMode;
  zoneName?: string;
  distanceToZone?: number;
  obstacleDistanceCm?: number;
}

export function StatusBanner({
  mode,
  zoneName,
  distanceToZone,
  obstacleDistanceCm,
}: StatusBannerProps) {
  const config = {
    NORMAL: {
      bg: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300',
      icon: CheckCircle2,
      title: 'SYSTEM NOMINAL — ALL CLEAR',
      desc: 'Motors operating at calibrated speed. Geofence and AI collision guard active.',
    },
    RESTRICTED_ZONE: {
      bg: 'bg-amber-950/40 border-amber-500/40 text-amber-300 animate-pulse',
      icon: ShieldAlert,
      title: `RESTRICTED ZONE ACTIVE: ${zoneName || 'GEO-ZONE 1'}`,
      desc: `Speed throttled to 100 PWM limit. Acoustic horn disabled. Distance to boundary: ${distanceToZone ? Math.round(distanceToZone) : 0}m.`,
    },
    EMERGENCY_BRAKE: {
      bg: 'bg-rose-950/60 border-rose-500/70 text-rose-200 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse',
      icon: AlertOctagon,
      title: 'EMERGENCY AUTO-BRAKE ENGAGED',
      desc: `Critical proximity threshold breached (${obstacleDistanceCm !== undefined ? obstacleDistanceCm : 0}cm). Motor PWM cut to 0.`,
    },
    NO_GPS: {
      bg: 'bg-sky-950/40 border-sky-500/30 text-sky-300',
      icon: MapPinOff,
      title: 'WAITING FOR SATELLITE FIX',
      desc: 'GPS receiver searching for NMEA constellations. Applying fail-safe restricted speed limits.',
    },
    DISCONNECTED: {
      bg: 'bg-slate-900/80 border-slate-700 text-slate-400',
      icon: Radio,
      title: 'OFFLINE / CONNECTION LOST',
      desc: 'Telemetry heartbeat lost. Reconnecting to Express gateway and ESP32 nodes...',
    },
  }[mode];

  const Icon = config.icon;

  return (
    <div
      className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl border shadow-lg transition-all duration-300 ${config.bg}`}
    >
      <div className="p-2.5 rounded-xl bg-black/20 flex-shrink-0">
        <Icon className="w-6 h-6" />
      </div>
      <div className="flex-1">
        <div className="text-sm font-bold tracking-wide uppercase font-mono">
          {config.title}
        </div>
        <div className="text-xs opacity-90 font-medium">
          {config.desc}
        </div>
      </div>
    </div>
  );
}
