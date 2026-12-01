"use client";

import React, { useState, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useSystemStore } from "@/store/systemStore";
import { TacticalMapWrapper } from "@/components/maps/TacticalMapWrapper";
import type { GeoZone, CircleZone } from "@/shared/types";
import { firestoreService } from "@/services/firestore.service";
import { DEFAULT_LOCATION, validateCoordinates } from "@/lib/gis/locationConfig";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Save,
  Volume2,
  VolumeX,
  Gauge,
  MapPin,
  Compass,
  Navigation,
  Crosshair,
  Sliders,
  Copy,
  Check,
  Trash2,
  CopyPlus,
  RefreshCw,
  Sparkles,
  Info,
  Radio,
  Layers,
  ArrowRight,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

// ─── Default Reference Zones ──────────────────────────────────────────────────

const INITIAL_ZONES: GeoZone[] = [
  {
    id: "zone-1",
    name: "KEC EEE & EIE Department",
    shape: {
      type: "circle",
      center: { latitude: 11.27433137163663, longitude: 77.60776507670889 },
      radiusM: 70,
    },
    speedLimitPWM: 100,
    isQuietZone: true,
    isRestricted: true,
    color: "var(--sys-amber)",
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
  },
  {
    id: "zone-2",
    name: "KEC IT Park & Kongu TBI Centre",
    shape: {
      type: "circle",
      center: { latitude: 11.27358246213858, longitude: 77.60712068618346 },
      radiusM: 60,
    },
    speedLimitPWM: 120,
    isQuietZone: false,
    isRestricted: true,
    color: "var(--sys-info)",
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
  },
  {
    id: "zone-3",
    name: "Kongu Bus Stand",
    shape: {
      type: "circle",
      center: { latitude: 11.273336035444302, longitude: 77.60783613039241 },
      radiusM: 50,
    },
    speedLimitPWM: 80,
    isQuietZone: false,
    isRestricted: true,
    color: "var(--sys-warning)",
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
  },
  {
    id: "zone-4",
    name: "KVITT Trust Building",
    shape: {
      type: "circle",
      center: { latitude: 11.273800223997624, longitude: 77.60768977182664 },
      radiusM: 45,
    },
    speedLimitPWM: 0,
    isQuietZone: true,
    isRestricted: true,
    color: "var(--sys-error)",
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
  },
];

type ZoneFilter = "ALL" | "RESTRICTED" | "QUIET" | "CLAMPS";

export default function AdminGeofencePage() {
  const shouldReduceMotion = useReducedMotion();
  const { telemetry } = useSystemStore();

  // ─── Component State ────────────────────────────────────────────────────────
  const [zones, setZones] = useState<GeoZone[]>(INITIAL_ZONES);
  const [selectedZoneId, setSelectedZoneId] = useState<string>("zone-1");
  const [activeFilter, setActiveFilter] = useState<ZoneFilter>("ALL");

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [deploymentState, setDeploymentState] = useState<
    "IDLE" | "DEPLOYING" | "DEPLOYED" | "ERROR"
  >("IDLE");
  const [copiedCoords, setCopiedCoords] = useState<boolean>(false);

  // ─── Real-Time Firestore Subscription ──────────────────────────────────────────
  useEffect(() => {
    const unsub = firestoreService.subscribeToGeofences((firestoreZones) => {
      if (firestoreZones.length > 0) {
        setZones(firestoreZones);
        if (!firestoreZones.some((z) => z.id === selectedZoneId)) {
          setSelectedZoneId(firestoreZones[0].id);
        }
      }
    });
    return () => unsub();
  }, [selectedZoneId]);

  // Derive active selected zone object
  const selectedZone = useMemo(() => {
    return (
      zones.find((z) => z.id === selectedZoneId) || zones[0] || INITIAL_ZONES[0]
    );
  }, [zones, selectedZoneId]);

  const circleShape = useMemo<CircleZone>(() => {
    if (selectedZone.shape.type === "circle") {
      return selectedZone.shape;
    }
    return {
      type: "circle",
      center: { latitude: DEFAULT_LOCATION.lat, longitude: DEFAULT_LOCATION.lng },
      radiusM: 50,
    };
  }, [selectedZone]);

  // Filtered zones list
  const filteredZones = useMemo(() => {
    if (activeFilter === "RESTRICTED")
      return zones.filter((z) => z.isRestricted);
    if (activeFilter === "QUIET") return zones.filter((z) => z.isQuietZone);
    if (activeFilter === "CLAMPS")
      return zones.filter((z) => z.speedLimitPWM < 255);
    return zones;
  }, [zones, activeFilter]);

  // Metric counts
  const quietZoneCount = useMemo(
    () => zones.filter((z) => z.isQuietZone).length,
    [zones],
  );
  const restrictedZoneCount = useMemo(
    () => zones.filter((z) => z.isRestricted).length,
    [zones],
  );

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleUpdateField = useCallback(
    (field: keyof GeoZone, value: unknown) => {
      setZones((prevZones) =>
        prevZones.map((z) => {
          if (z.id === selectedZone.id) {
            return {
              ...z,
              [field]: value,
              updatedAt: new Date().toISOString(),
            };
          }
          return z;
        }),
      );
      setHasUnsavedChanges(true);
      setDeploymentState("IDLE");
    },
    [selectedZone.id],
  );

  const handleUpdateCircleGeometry = useCallback(
    (updates: Partial<CircleZone["center"]> & { radiusM?: number }) => {
      const updatedShape: CircleZone = {
        type: "circle",
        center: {
          latitude:
            updates.latitude !== undefined
              ? updates.latitude
              : circleShape.center.latitude,
          longitude:
            updates.longitude !== undefined
              ? updates.longitude
              : circleShape.center.longitude,
        },
        radiusM:
          updates.radiusM !== undefined ? updates.radiusM : circleShape.radiusM,
      };

      handleUpdateField("shape", updatedShape);
    },
    [circleShape, handleUpdateField],
  );

  const handleAddZone = useCallback(() => {
    const newId = `zone-${Date.now()}`;
    const isValid = validateCoordinates(telemetry?.gps.latitude, telemetry?.gps.longitude);
    const newZone: GeoZone = {
      id: newId,
      name: `Security Perimeter ${zones.length + 1}`,
      shape: {
        type: "circle",
        center: {
          latitude: isValid && telemetry?.gps ? telemetry.gps.latitude : DEFAULT_LOCATION.lat,
          longitude: isValid && telemetry?.gps ? telemetry.gps.longitude : DEFAULT_LOCATION.lng,
        },
        radiusM: 45,
      },
      speedLimitPWM: 100,
      isQuietZone: false,
      isRestricted: true,
      color: "#38bdf8",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setZones((prev) => [...prev, newZone]);
    setSelectedZoneId(newId);
    setHasUnsavedChanges(true);
    setDeploymentState("IDLE");
  }, [zones.length, telemetry?.gps]);

  const handleDuplicateZone = useCallback(() => {
    const dupId = `zone-${Date.now()}`;
    const duplicated: GeoZone = {
      ...selectedZone,
      id: dupId,
      name: `${selectedZone.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setZones((prev) => [...prev, duplicated]);
    setSelectedZoneId(dupId);
    setHasUnsavedChanges(true);
    setDeploymentState("IDLE");
  }, [selectedZone]);

  const handleDeleteZone = useCallback(
    async (id: string) => {
      if (zones.length <= 1) return;
      const remaining = zones.filter((z) => z.id !== id);
      setZones(remaining);
      setSelectedZoneId(remaining[0].id);
      await firestoreService.deleteGeofence(id);
      setHasUnsavedChanges(true);
      setDeploymentState("IDLE");
    },
    [zones],
  );

  const handleUseBotLocation = useCallback(() => {
    if (telemetry?.gps.latitude && telemetry?.gps.longitude) {
      handleUpdateCircleGeometry({
        latitude: telemetry.gps.latitude,
        longitude: telemetry.gps.longitude,
      });
    }
  }, [telemetry?.gps, handleUpdateCircleGeometry]);

  const handleCopyCoords = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      const text = `${circleShape.center.latitude.toFixed(6)}, ${circleShape.center.longitude.toFixed(6)}`;
      navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    }
  }, [circleShape.center]);

  const handleDeploy = useCallback(async () => {
    setDeploymentState("DEPLOYING");

    try {
      // 1. Persist each zone to Cloud Firestore
      for (const z of zones) {
        await firestoreService.saveGeofence(z);
      }

      // 2. Push dynamic geofence configuration to backend & MCU edge endpoint
      const res = await fetch("/api/bot1/geofence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zones }),
      });

      if (res.ok) {
        setDeploymentState("DEPLOYED");
        setHasUnsavedChanges(false);
        setTimeout(() => setDeploymentState("IDLE"), 4000);
      } else {
        setDeploymentState("ERROR");
        setTimeout(() => setDeploymentState("IDLE"), 4000);
      }
    } catch {
      setDeploymentState("ERROR");
      setTimeout(() => setDeploymentState("IDLE"), 4000);
    }
  }, [zones]);

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto w-full font-sans select-none pb-12">
      {/* ═══════════════════════════════════════════════════════════════
          1. GLOBAL GEOFENCE COMMAND BAR
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                GEOFENCE PERIMETER &amp; SAFETY POLICY ENGINE
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  hasUnsavedChanges
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-400 animate-pulse"
                    : deploymentState === "DEPLOYED"
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                }`}
              >
                {hasUnsavedChanges
                  ? "● LOCAL CHANGES PENDING"
                  : deploymentState === "DEPLOYED"
                    ? "✓ EDGE POLICY SYNCHRONIZED"
                    : "● POLICIES SYNCHRONIZED"}
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono mt-0.5">
              Haversine Boundary Regulation &bull; Automatic Motor PWM Clamping
              &bull; Acoustic Horn Suppression
            </p>
          </div>
        </div>

        {/* Global Policy Stats & Deploy CTA */}
        <div className="flex items-center gap-3 flex-wrap font-mono text-xs">
          <div className="hidden sm:flex items-center gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              TOTAL:{" "}
              <strong className="text-[var(--sys-text-primary)]">
                {zones.length} ZONES
              </strong>
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              RESTRICTED:{" "}
              <strong className="text-amber-400">{restrictedZoneCount}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              QUIET: <strong className="text-sky-400">{quietZoneCount}</strong>
            </span>
          </div>

          {/* Primary Deploy Action Button */}
          <button
            type="button"
            onClick={handleDeploy}
            disabled={deploymentState === "DEPLOYING"}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer ${
              deploymentState === "DEPLOYED"
                ? "bg-emerald-500 text-slate-950 shadow-emerald-500/30"
                : hasUnsavedChanges
                  ? "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20 animate-pulse"
                  : "bg-[var(--sys-accent)] hover:bg-[var(--sys-accent-light)] text-white shadow-[var(--sys-accent)]/20"
            }`}
          >
            {deploymentState === "DEPLOYING" ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : deploymentState === "DEPLOYED" ? (
              <Check className="w-4 h-4" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {deploymentState === "DEPLOYING"
                ? "DEPLOYING TO EDGE..."
                : deploymentState === "DEPLOYED"
                  ? "DEPLOYED TO EDGE NODES"
                  : hasUnsavedChanges
                    ? "DEPLOY PENDING POLICIES"
                    : "DEPLOY PERIMETERS"}
            </span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          2. MAIN GEOFENCE WORKSPACE: Left Registry + Right Config
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── Left Column: Safety Zone Registry (4 Cols) ── */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md flex flex-col gap-3 font-mono">
            {/* Registry Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)] text-xs">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase">
                  Safety Zone Registry ({zones.length})
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddZone}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] hover:bg-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[11px] font-bold transition-all cursor-pointer"
                title="Create New Geofence Perimeter"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>NEW ZONE</span>
              </button>
            </div>

            {/* Filter Pill Switcher */}
            <div className="grid grid-cols-4 gap-1 p-0.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[10px] text-center font-bold">
              {(["ALL", "RESTRICTED", "QUIET", "CLAMPS"] as const).map(
                (filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setActiveFilter(filter)}
                    className={`py-1 rounded-lg transition-colors cursor-pointer ${
                      activeFilter === filter
                        ? "bg-[var(--sys-accent)] text-white shadow-xs"
                        : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                    }`}
                  >
                    {filter}
                  </button>
                ),
              )}
            </div>

            {/* Configured Zones List */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredZones.map((z) => {
                const isSelected = selectedZone.id === z.id;
                const isCircle = z.shape.type === "circle";
                const radM = z.shape.type === "circle" ? z.shape.radiusM : 50;

                return (
                  <div
                    key={z.id}
                    onClick={() => setSelectedZoneId(z.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[color-mix(in_srgb,var(--sys-accent)_10%,var(--sys-bg-primary))] border-[var(--sys-accent)] ring-1 ring-[var(--sys-accent)] shadow-sm"
                        : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] hover:border-[var(--sys-accent)]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                          style={{ backgroundColor: z.color }}
                        />
                        <span className="font-bold text-xs text-[var(--sys-text-primary)] truncate">
                          {z.name}
                        </span>
                      </div>

                      {z.isQuietZone && (
                        <span
                          className="p-1 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0"
                          title="Horn Output Suppressed Inside"
                        >
                          <VolumeX className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    {/* Zone Tags & Footprint Summary */}
                    <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)] pt-1 border-t border-[var(--sys-border)]">
                      <span>
                        RADIUS:{" "}
                        <strong className="text-[var(--sys-text-primary)]">
                          {radM}m
                        </strong>
                      </span>
                      <span className="font-bold text-sky-400">
                        {z.speedLimitPWM} PWM (
                        {Math.round((z.speedLimitPWM / 255) * 100)}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Active Policy Summary Card ── */}
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md font-mono text-xs space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sys-accent)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Zone Policy Snapshot
              </span>
              <span className="text-[10px] text-emerald-400 font-bold">
                READY
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">
                  ACTIVE ZONE:
                </span>
                <strong className="text-[var(--sys-text-primary)] truncate max-w-[170px]">
                  {selectedZone.name}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">
                  BOUNDARY FOOTPRINT:
                </span>
                <span className="text-[var(--sys-text-primary)]">
                  {circleShape.radiusM}m Radius
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">
                  SPEED LIMIT:
                </span>
                <strong className="text-amber-400">
                  {selectedZone.speedLimitPWM} PWM (
                  {Math.round((selectedZone.speedLimitPWM / 255) * 100)}% Max)
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">
                  HORN SUPPRESSION:
                </span>
                <strong
                  className={
                    selectedZone.isQuietZone
                      ? "text-amber-400"
                      : "text-slate-400"
                  }
                >
                  {selectedZone.isQuietZone ? "MUTED (ACTIVE)" : "PERMITTED"}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Column: Perimeter Configuration Workspace (8 Cols) ── */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Main Configuration Panel */}
          <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-5">
            {/* Header & Quick Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--sys-border)] font-mono text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded-full shadow-xs"
                  style={{ backgroundColor: selectedZone.color }}
                />
                <h2 className="text-sm font-bold uppercase text-[var(--sys-text-primary)]">
                  Perimeter Policy: {selectedZone.name}
                </h2>
              </div>

              {/* Duplicate & Delete Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDuplicateZone}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                  title="Duplicate current zone"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span className="text-[10px]">DUPLICATE</span>
                </button>

                {zones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteZone(selectedZone.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 transition-colors cursor-pointer"
                    title="Delete current zone"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="text-[10px]">DELETE</span>
                  </button>
                )}
              </div>
            </div>

            {/* Section 1: Identity & Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-8">
                <label className="text-[11px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase">
                  Zone Designation Name
                </label>
                <input
                  type="text"
                  value={selectedZone.name}
                  onChange={(e) => handleUpdateField("name", e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded-xl text-xs font-semibold text-[var(--sys-text-primary)] focus:outline-none focus:border-[var(--sys-accent)]"
                  placeholder="e.g. Hospital Quiet Zone Alpha"
                />
              </div>

              <div className="md:col-span-4">
                <label className="text-[11px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase">
                  Map Boundary Color
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={selectedZone.color}
                    onChange={(e) => handleUpdateField("color", e.target.value)}
                    className="w-9 h-9 p-0.5 bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded-xl cursor-pointer"
                  />
                  <input
                    type="text"
                    value={selectedZone.color}
                    onChange={(e) => handleUpdateField("color", e.target.value)}
                    className="w-full px-2.5 py-2 bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded-xl text-xs font-mono font-bold text-[var(--sys-text-primary)] uppercase focus:outline-none focus:border-[var(--sys-accent)]"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Perimeter Geometry & Center Coordinates */}
            <div className="p-4 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] space-y-3 font-mono">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-[var(--sys-border)]">
                <span className="font-bold text-[var(--sys-accent)] uppercase flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" /> Perimeter Center &amp;
                  Footprint
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseBotLocation}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--sys-accent)] hover:underline cursor-pointer"
                    title="Populate center coordinates with rover's current GPS position"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>USE CURRENT BOT GPS</span>
                  </button>

                  <span className="text-[var(--sys-border)]">•</span>

                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    className="inline-flex items-center gap-1 text-[10px] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] cursor-pointer"
                  >
                    {copiedCoords ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedCoords ? "COPIED" : "COPY"}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] text-[var(--sys-text-secondary)] uppercase">
                    Center Latitude
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={circleShape.center.latitude}
                    onChange={(e) =>
                      handleUpdateCircleGeometry({
                        latitude: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full mt-1 px-2.5 py-1.5 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-lg text-xs font-mono font-bold text-[var(--sys-text-primary)] focus:outline-none focus:border-[var(--sys-accent)]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[var(--sys-text-secondary)] uppercase">
                    Center Longitude
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={circleShape.center.longitude}
                    onChange={(e) =>
                      handleUpdateCircleGeometry({
                        longitude: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full mt-1 px-2.5 py-1.5 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-lg text-xs font-mono font-bold text-[var(--sys-text-primary)] focus:outline-none focus:border-[var(--sys-accent)]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[var(--sys-text-secondary)] uppercase">
                    Radius (Meters)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="500"
                    value={circleShape.radiusM}
                    onChange={(e) =>
                      handleUpdateCircleGeometry({
                        radiusM: Math.max(5, parseInt(e.target.value) || 10),
                      })
                    }
                    className="w-full mt-1 px-2.5 py-1.5 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-lg text-xs font-mono font-bold text-[var(--sys-accent)] focus:outline-none focus:border-[var(--sys-accent)]"
                  />
                </div>
              </div>

              {/* Radius Quick Slider */}
              <div className="pt-2">
                <div className="flex justify-between text-[10px] text-[var(--sys-text-secondary)] mb-1">
                  <span>Perimeter Boundary Slider</span>
                  <span className="font-bold text-[var(--sys-text-primary)]">
                    {circleShape.radiusM} meters footprint
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="300"
                  step="5"
                  value={circleShape.radiusM}
                  onChange={(e) =>
                    handleUpdateCircleGeometry({
                      radiusM: Number(e.target.value),
                    })
                  }
                  className="w-full h-1.5 bg-[var(--sys-bg-secondary)] rounded-lg appearance-none cursor-pointer accent-[var(--sys-accent)]"
                />
              </div>
            </div>

            {/* Section 3: Safety Policies (Speed Clamp & Quiet Zone) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Restricted Speed Policy */}
              <div className="p-4 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col justify-between space-y-3 font-mono">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--sys-text-primary)] mb-1">
                    <span className="flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-amber-400" /> Speed
                      Policy (PWM Clamp)
                    </span>
                    <span className="text-amber-400 font-extrabold">
                      {selectedZone.speedLimitPWM} PWM
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--sys-text-secondary)] leading-relaxed">
                    Automatically limits L298N motor PWM duty cycle upon vehicle
                    entry to this perimeter.
                  </p>
                </div>

                <div>
                  <input
                    type="range"
                    min="40"
                    max="200"
                    step="5"
                    value={selectedZone.speedLimitPWM}
                    onChange={(e) =>
                      handleUpdateField("speedLimitPWM", Number(e.target.value))
                    }
                    className="w-full h-1.5 bg-[var(--sys-bg-secondary)] rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[9px] text-[var(--sys-text-secondary)] mt-1">
                    <span>40 PWM (Creep)</span>
                    <span className="text-amber-400 font-bold">
                      {Math.round((selectedZone.speedLimitPWM / 255) * 100)}%
                      Cap
                    </span>
                    <span>200 PWM (Fast)</span>
                  </div>
                </div>
              </div>

              {/* Quiet Zone Horn Suppression Policy */}
              <div className="p-4 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col justify-between space-y-3 font-mono">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--sys-text-primary)] mb-1">
                    <span className="flex items-center gap-1.5">
                      <VolumeX className="w-3.5 h-3.5 text-sky-400" />{" "}
                      Quiet-Zone Policy
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.2 rounded ${selectedZone.isQuietZone ? "bg-amber-500/20 text-amber-400" : "bg-slate-800 text-slate-400"}`}
                    >
                      {selectedZone.isQuietZone ? "MUTED" : "UNRESTRICTED"}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--sys-text-secondary)] leading-relaxed">
                    Suppresses physical and remote acoustic horn trigger; plays
                    3-beep warning if attempted.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleUpdateField("isQuietZone", !selectedZone.isQuietZone)
                  }
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    selectedZone.isQuietZone
                      ? "bg-amber-500/15 border-amber-400/60 text-amber-300 shadow-xs"
                      : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                  }`}
                >
                  {selectedZone.isQuietZone ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {selectedZone.isQuietZone
                      ? "Quiet Zone Active (Horn Muted)"
                      : "Enable Horn Suppression"}
                  </span>
                </button>
              </div>
            </div>

            {/* Section 4: Live GIS Map Perimeter Preview */}
            <div className="space-y-2 pt-2 border-t border-[var(--sys-border)] font-mono">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--sys-text-primary)] uppercase flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" /> Live Perimeter
                  Visualizer (Leaflet GIS)
                </span>
                <span className="text-[10px] text-[var(--sys-text-secondary)]">
                  Active Radius: {circleShape.radiusM}m
                </span>
              </div>

              <div className="h-[360px] rounded-2xl overflow-hidden border border-[var(--sys-border)] bg-black relative shadow-inner">
                <TacticalMapWrapper
                  height="100%"
                  showControls={true}
                  enableRouting={false}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
