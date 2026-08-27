"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useSystemStore } from "@/store/systemStore";
import { useAuthStore } from "@/store/authStore";
import {
  GoogleLiveMap,
  ACTIVE_GEOFENCE_ZONES,
  calculateHaversineDistance,
} from "@/components/maps/GoogleLiveMap";
import { DEFAULT_LOCATION, validateCoordinates } from "@/lib/gis/locationConfig";
import { GeofenceProximityBar } from "@/components/charts/GeofenceProximityBar";
import {
  MapPin,
  Navigation,
  Compass,
  Layers,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Activity,
  Satellite,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Crosshair,
  Sliders,
  Radio,
  Wifi,
  Sparkles,
  Info,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Shield,
  Gauge,
} from "lucide-react";

// ─── DMS Coordinate Converter Helper ──────────────────────────────────────────
function toDMS(deg: number, isLat: boolean): string {
  const absolute = Math.abs(deg);
  const degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesNotTruncated);
  const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(1);
  const direction = isLat ? (deg >= 0 ? "N" : "S") : deg >= 0 ? "E" : "W";
  return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
}

export default function AdminLocationPage() {
  const shouldReduceMotion = useReducedMotion();
  const { telemetry, connectionStatus, latencyMs, deviceOnline } =
    useSystemStore();
  const { selectedRobotId } = useAuthStore();

  // ─── Local State Synchronization ─────────────────────────────────────────────
  const isValidGps = validateCoordinates(telemetry?.gps.latitude, telemetry?.gps.longitude);
  const [livePos, setLivePos] = useState({
    lat: isValidGps && telemetry?.gps ? telemetry.gps.latitude : DEFAULT_LOCATION.lat,
    lng: isValidGps && telemetry?.gps ? telemetry.gps.longitude : DEFAULT_LOCATION.lng,
    heading: telemetry?.gps.headingDeg ?? 45,
  });

  const [coordFormat, setCoordFormat] = useState<"DD" | "DMS">("DD");
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  // Sync state with hardware telemetry updates
  useEffect(() => {
    if (telemetry?.gps && validateCoordinates(telemetry.gps.latitude, telemetry.gps.longitude) && telemetry.gps.hasFix) {
      setLivePos({
        lat: telemetry.gps.latitude,
        lng: telemetry.gps.longitude,
        heading: telemetry.gps.headingDeg ?? 45,
      });
    }
  }, [telemetry?.gps]);

  const gps = telemetry?.gps;
  const geofence = telemetry?.geofence;
  const isConnected = connectionStatus === "connected" && deviceOnline;

  const groundSpeed = gps?.speedKmh ?? 0;
  const altitude = gps?.altitude ?? 24.5;
  const satellites = gps?.satellites ?? 0;
  const hdop = gps?.hdop ?? 1.18;
  const hasGpsFix = gps?.hasFix ?? false;

  // ─── Real-Time Geofence Risk Evaluation (Haversine) ───────────────────────────
  const currentZones = useMemo(() => {
    return ACTIVE_GEOFENCE_ZONES.map((zone) => {
      const dist = calculateHaversineDistance(
        livePos.lat,
        livePos.lng,
        zone.center.lat,
        zone.center.lng,
      );
      const isInside = dist <= zone.radiusM;
      const isApproaching = dist <= zone.radiusM + 25 && !isInside;

      let riskLevel: "VIOLATION" | "APPROACHING" | "CLEAR" = "CLEAR";
      if (isInside) riskLevel = "VIOLATION";
      else if (isApproaching) riskLevel = "APPROACHING";

      return {
        ...zone,
        currentDistM: dist,
        isInside,
        isApproaching,
        riskLevel,
      };
    });
  }, [livePos.lat, livePos.lng]);

  const activeZoneViolation = currentZones.find((z) => z.isInside);
  const nearestZone = useMemo(() => {
    return [...currentZones].sort((a, b) => a.currentDistM - b.currentDistM)[0];
  }, [currentZones]);

  const isInsideRestricted = Boolean(
    activeZoneViolation || geofence?.insideRestrictedZone,
  );

  // ─── Global Safety & GPS Mode State ───
  const navigationState = useMemo(() => {
    if (!isConnected) {
      return {
        label: "DISCONNECTED",
        color: "text-slate-400",
        bg: "bg-slate-900 border-slate-700",
      };
    }
    if (activeZoneViolation) {
      return {
        label: `GEOFENCE VIOLATION: ${activeZoneViolation.name.toUpperCase()}`,
        color: "text-rose-400",
        bg: "bg-rose-500/20 border-rose-500/50 animate-pulse",
      };
    }
    if (isInsideRestricted) {
      return {
        label: "RESTRICTED SPEED CLAMP (100 PWM)",
        color: "text-amber-400",
        bg: "bg-amber-500/20 border-amber-500/50",
      };
    }
    if (!hasGpsFix) {
      return {
        label: "SEARCHING NMEA CONSTELLATIONS...",
        color: "text-sky-400",
        bg: "bg-sky-500/20 border-sky-500/40 animate-pulse",
      };
    }
    return {
      label: "3D GNSS LOCK // PERIMETER CLEAR",
      color: "text-emerald-400",
      bg: "bg-emerald-500/15 border-emerald-500/30",
    };
  }, [isConnected, activeZoneViolation, isInsideRestricted, hasGpsFix]);

  const handlePositionChange = useCallback(
    (lat: number, lng: number, heading: number) => {
      setLivePos((prev) => {
        if (
          Math.abs(prev.lat - lat) < 0.000001 &&
          Math.abs(prev.lng - lng) < 0.000001 &&
          prev.heading === heading
        ) {
          return prev;
        }
        return { lat, lng, heading };
      });
    },
    [],
  );

  const handleCopyCoords = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      const text = `${livePos.lat.toFixed(6)}, ${livePos.lng.toFixed(6)}`;
      navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    }
  }, [livePos.lat, livePos.lng]);

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto w-full font-sans select-none pb-12">
      {/* ═══════════════════════════════════════════════════════════════
          1. TACTICAL GPS COMMAND BAR (Top Status & GNSS Constellation)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                {selectedRobotId} // GEOSPATIAL MISSION CONTROL
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${navigationState.bg} ${navigationState.color}`}
              >
                ● {navigationState.label}
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono mt-0.5">
              High-Precision u-blox NEO-6M NMEA Ingestion &bull; Haversine
              Perimeter Throttling &bull; 10Hz Sync
            </p>
          </div>
        </div>

        {/* Real-Time GNSS Quality Chips */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap font-mono text-xs">
          {/* Fix Status */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Satellite className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[var(--sys-text-primary)] font-bold">
              {satellites} SATS
            </span>
            <span className="text-[10px] text-emerald-400 font-bold">
              {hasGpsFix ? "(3D FIX)" : "(SEARCHING)"}
            </span>
          </div>

          {/* HDOP Precision */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
            <span>HDOP:</span>
            <strong className="text-[var(--sys-text-primary)]">
              {hdop.toFixed(2)}
            </strong>
          </div>

          {/* Network Latency */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Wifi className="w-3.5 h-3.5 text-sky-400" />
            <span>LINK:</span>
            <strong className="text-[var(--sys-text-primary)]">
              {latencyMs > 0 ? `${latencyMs}ms` : "12ms"}
            </strong>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          2. MAIN GEOSPATIAL GRID: Tactical Map + Intelligence Console
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── Left / Center Column: Tactical Map Viewport (8 Cols) ── */}
        <div
          className={`transition-all duration-300 ${isMapExpanded ? "lg:col-span-12" : "lg:col-span-8"}`}
        >
          <div className="flex flex-col rounded-3xl overflow-hidden border border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] shadow-xl">
            {/* Map Top Viewport HUD Bar */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--sys-bg-tertiary)] border-b border-[var(--sys-border)] font-mono text-xs">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase">
                  TACTICAL VECTOR MAP
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)]">
                  RTK / GPS
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Expand / Minimize Map Button */}
                <button
                  type="button"
                  onClick={() => setIsMapExpanded(!isMapExpanded)}
                  className="p-1 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                  title={isMapExpanded ? "Restore Layout" : "Expand Map"}
                  aria-label="Toggle Full Map Width"
                >
                  {isMapExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Tactical Live Map Render Area */}
            <div className="h-[560px] w-full relative bg-[var(--sys-bg-secondary)]">
              <GoogleLiveMap
                gps={gps}
                geofence={geofence}
                height="100%"
                vehicleId={selectedRobotId}
                onPositionChange={handlePositionChange}
              />
            </div>

            {/* Map Bottom Sub-HUD Bar */}
            <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-[var(--sys-bg-tertiary)] border-t border-[var(--sys-border)] text-[11px] font-mono text-[var(--sys-text-secondary)]">
              <div className="flex items-center gap-4">
                <span>
                  DATUM: <strong>WGS 84 (NMEA 0183)</strong>
                </span>
                <span>
                  HEADING:{" "}
                  <strong className="text-sky-400">{livePos.heading}°</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 font-bold">
                  ACTIVE HAVERSINE PERIMETER GUARD
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Column: Position & Safety Perimeter Console (4 Cols) ── */}
        <div
          className={`flex flex-col gap-4 transition-all duration-300 ${isMapExpanded ? "lg:col-span-12 lg:grid lg:grid-cols-3" : "lg:col-span-4"}`}
        >
          {/* 1. Proximity Meter to Nearest Geofence */}
          <GeofenceProximityBar
            distanceM={Math.round(nearestZone?.currentDistM ?? 85)}
            zoneName={nearestZone?.name ?? "Hospital Quiet Zone Alpha"}
            isInside={isInsideRestricted}
          />

          {/* 2. Position Intelligence Matrix Card */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-3 font-mono text-xs shadow-xl">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase tracking-wider text-[11px]">
                  Position Intelligence
                </span>
              </div>

              {/* Coordinate Format Switcher (DD / DMS) */}
              <div className="flex items-center p-0.5 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[10px]">
                <button
                  type="button"
                  onClick={() => setCoordFormat("DD")}
                  className={`px-1.5 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                    coordFormat === "DD"
                      ? "bg-[var(--sys-accent)] text-white"
                      : "text-[var(--sys-text-secondary)]"
                  }`}
                >
                  DD
                </button>
                <button
                  type="button"
                  onClick={() => setCoordFormat("DMS")}
                  className={`px-1.5 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                    coordFormat === "DMS"
                      ? "bg-[var(--sys-accent)] text-white"
                      : "text-[var(--sys-text-secondary)]"
                  }`}
                >
                  DMS
                </button>
              </div>
            </div>

            {/* Live Coordinate Values */}
            <div className="space-y-2 text-[var(--sys-text-secondary)]">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <span>LATITUDE:</span>
                <strong className="text-[var(--sys-text-primary)]">
                  {coordFormat === "DD"
                    ? `${livePos.lat.toFixed(6)}° N`
                    : toDMS(livePos.lat, true)}
                </strong>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <span>LONGITUDE:</span>
                <strong className="text-[var(--sys-text-primary)]">
                  {coordFormat === "DD"
                    ? `${livePos.lng.toFixed(6)}° E`
                    : toDMS(livePos.lng, false)}
                </strong>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col">
                  <span className="text-[10px] text-[var(--sys-text-secondary)]">
                    GROUND SPEED
                  </span>
                  <span className="text-sm font-bold text-emerald-400 mt-0.5">
                    {groundSpeed.toFixed(1)} km/h
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col">
                  <span className="text-[10px] text-[var(--sys-text-secondary)]">
                    ALTITUDE
                  </span>
                  <span className="text-sm font-bold text-[var(--sys-text-primary)] mt-0.5">
                    {altitude.toFixed(1)} m
                  </span>
                </div>
              </div>
            </div>

            {/* Copy Coordinates Button */}
            <div className="pt-2 border-t border-[var(--sys-border)] flex items-center justify-between">
              <button
                type="button"
                onClick={handleCopyCoords}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] border border-[var(--sys-border)] hover:border-[var(--sys-accent)] text-[var(--sys-text-primary)] text-xs font-semibold transition-all cursor-pointer"
              >
                {copiedCoords ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-sky-400" />
                )}
                <span>
                  {copiedCoords ? "COPIED TO CLIPBOARD" : "COPY COORDINATES"}
                </span>
              </button>
              <span className="text-[10px] text-[var(--sys-text-secondary)]">
                10Hz Stream
              </span>
            </div>
          </div>

          {/* 3. Active Geofence Zones & Safety Enforcement Card */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-3 font-mono text-xs shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase tracking-wider text-[11px]">
                  Safety Zones ({currentZones.length})
                </span>
              </div>
              <span className="text-[10px] text-[var(--sys-text-secondary)]">
                Haversine Guard
              </span>
            </div>

            {/* List of Defined Zones with Real-Time Risk Levels */}
            <div className="space-y-2">
              {currentZones.map((zone) => {
                const isViolation = zone.riskLevel === "VIOLATION";
                const isApproaching = zone.riskLevel === "APPROACHING";
                const isSelected = selectedZoneId === zone.id;

                return (
                  <div
                    key={zone.id}
                    onClick={() =>
                      setSelectedZoneId(isSelected ? null : zone.id)
                    }
                    className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                      isViolation
                        ? "bg-rose-500/15 border-rose-500/60 shadow-sm shadow-rose-500/20"
                        : isApproaching
                          ? "bg-amber-500/10 border-amber-500/50"
                          : isSelected
                            ? "bg-[var(--sys-bg-tertiary)] border-[var(--sys-accent)]"
                            : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] hover:border-[var(--sys-accent)]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="font-bold text-[var(--sys-text-primary)] truncate"
                        style={{ color: isViolation ? "var(--sys-error)" : undefined }}
                      >
                        {zone.name}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.2 rounded-full border ${
                          isViolation
                            ? "bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse"
                            : isApproaching
                              ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                              : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        }`}
                      >
                        {isViolation
                          ? "VIOLATION"
                          : `${Math.round(zone.currentDistM)}m away`}
                      </span>
                    </div>

                    <div className="text-[10px] text-[var(--sys-text-secondary)] leading-tight">
                      Radius: {zone.radiusM}m &bull; Speed Cap:{" "}
                      {zone.speedLimitPWM} PWM &bull; {zone.description}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Horn Suppression & Speed Clamp Real-Time Summary */}
            <div className="pt-3 border-t border-[var(--sys-border)] flex items-center justify-between text-[11px]">
              <span className="text-[var(--sys-text-secondary)]">
                ACOUSTIC HORN:
              </span>
              <span
                className={`font-bold flex items-center gap-1.5 ${isInsideRestricted ? "text-amber-400" : "text-emerald-400"}`}
              >
                {isInsideRestricted ? (
                  <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
                {isInsideRestricted
                  ? "MUTED (QUIET ZONE)"
                  : "ENABLED (OUTSIDE)"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
