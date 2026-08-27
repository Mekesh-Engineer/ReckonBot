'use client';

import React from 'react';
import { MapPin, Navigation } from 'lucide-react';

interface GeofenceProximityBarProps {
  distanceM: number;
  maxDistanceM?: number;
  zoneName: string;
  isInside: boolean;
}

export function GeofenceProximityBar({
  distanceM,
  maxDistanceM = 100,
  zoneName,
  isInside,
}: GeofenceProximityBarProps) {
  const clampedDistance = Math.max(0, Math.min(maxDistanceM, distanceM));
  const progressPercent = Math.max(0, 100 - (clampedDistance / maxDistanceM) * 100);

  return (
    <div className="flex flex-col gap-2 p-4 bg-[var(--sys-bg-secondary)] rounded-2xl border border-[var(--sys-border)] transition-colors duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Navigation className="w-4 h-4 text-sky-400" />
          <span>Geofence Proximity Meter</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <MapPin className="w-3 h-3 text-amber-400" />
          <span className="text-slate-300 font-bold">{zoneName}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative w-full h-3 bg-slate-900/80 rounded-full overflow-hidden border border-slate-700/50">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isInside
              ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)]'
              : 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.5)]'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-slate-400">
          Status: {isInside ? 'INSIDE RESTRICTED PERIMETER' : 'OUTSIDE ZONE'}
        </span>
        <span className={`font-bold ${isInside ? 'text-amber-400' : 'text-sky-400'}`}>
          {isInside ? '0m' : `${Math.round(distanceM)}m to boundary`}
        </span>
      </div>
    </div>
  );
}
