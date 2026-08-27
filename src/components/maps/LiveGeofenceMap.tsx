'use client';

import React from 'react';
import { MapPin, Shield, Navigation, Compass, Radio } from 'lucide-react';
import type { GPSData, GeofenceStatus } from '@/shared/types';
import { DEFAULT_LOCATION, validateCoordinates } from '@/lib/gis/locationConfig';

interface LiveGeofenceMapProps {
  gps?: GPSData;
  geofence?: GeofenceStatus;
}

export function LiveGeofenceMap({ gps, geofence }: LiveGeofenceMapProps) {
  const isValidGps = validateCoordinates(gps?.latitude, gps?.longitude);
  const hasFix = Boolean(gps?.hasFix && isValidGps);
  const lat = hasFix && gps ? gps.latitude : DEFAULT_LOCATION.lat;
  const lon = hasFix && gps ? gps.longitude : DEFAULT_LOCATION.lng;
  const speed = gps?.speedKmh ?? 0;
  const satellites = gps?.satellites ?? 0;

  return (
    <div className="relative flex flex-col w-full h-full min-h-[360px] bg-[#0c1222] rounded-3xl overflow-hidden border border-[rgba(99,115,175,0.25)] shadow-2xl p-4">
      {/* Header Info */}
      <div className="flex items-center justify-between z-10 mb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <div className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <span>V2X Live Tactical Map & Geofence</span>
              {!hasFix && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                  KEC DEFAULT
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {hasFix
                ? `${lat.toFixed(6)}° N, ${lon.toFixed(6)}° E`
                : `${DEFAULT_LOCATION.name} (${lat.toFixed(6)}° N, ${lon.toFixed(6)}° E)`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
            SATS: <span className="text-emerald-400 font-bold">{satellites}</span>
          </span>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
            SPD: <span className="text-sky-400 font-bold">{speed.toFixed(1)} km/h</span>
          </span>
        </div>
      </div>

      {/* Interactive Radar Visualizer Screen */}
      <div className="relative flex-1 w-full bg-[#070b14] rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
        {/* Radar Rings Grid */}
        <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
          <div className="w-[85%] h-[85%] rounded-full border border-sky-500/40 border-dashed animate-pulse" />
          <div className="absolute w-[60%] h-[60%] rounded-full border border-sky-500/50" />
          <div className="absolute w-[35%] h-[35%] rounded-full border border-sky-500/60" />
          <div className="absolute w-full h-[1px] bg-sky-500/30" />
          <div className="absolute h-full w-[1px] bg-sky-500/30" />
        </div>

        {/* Restricted Geofence Perimeter Simulation */}
        <div className="absolute w-48 h-48 rounded-full bg-amber-500/10 border-2 border-amber-400/60 border-dashed flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.2)]">
          <div className="absolute -top-3 px-2 py-0.5 rounded bg-amber-500/30 border border-amber-400/50 text-[10px] font-bold font-mono text-amber-300">
            {geofence?.nearestZoneName || 'RESTRICTED PERIMETER (RADIUS: 50m)'}
          </div>
        </div>

        {/* Rover Position Marker */}
        <div className="relative z-10 flex flex-col items-center group cursor-pointer transition-transform duration-300 hover:scale-110">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-10 h-10 rounded-full bg-sky-400/30 animate-ping" />
            <div
              className="w-8 h-8 rounded-full bg-sky-500 border-2 border-white shadow-[0_0_20px_#38bdf8] flex items-center justify-center text-slate-950 font-bold transition-transform duration-200"
              style={{ transform: `rotate(${gps?.headingDeg ?? 45}deg)` }}
            >
              <Navigation className="w-4 h-4 fill-current" />
            </div>
          </div>
          <div className="mt-1.5 px-2 py-0.5 rounded-full bg-slate-950/90 border border-sky-500/50 text-[10px] font-mono font-bold text-sky-300">
            BOT_01
          </div>
        </div>

        {/* Tactical Coordinates Overlay */}
        <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400 space-y-0.5">
          <div>HDOP: <span className="text-slate-200">{gps?.hdop?.toFixed(2) ?? '1.2'}</span></div>
          <div>ALTITUDE: <span className="text-slate-200">{gps?.altitude?.toFixed(1) ?? '24.5'} m</span></div>
        </div>

        <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400">
          {geofence?.insideRestrictedZone ? (
            <span className="text-amber-400 font-bold flex items-center gap-1">
              <Shield className="w-3 h-3" /> INSIDE RESTRICTED PERIMETER
            </span>
          ) : (
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <MapPin className="w-3 h-3" /> CLEAR ZONE
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
