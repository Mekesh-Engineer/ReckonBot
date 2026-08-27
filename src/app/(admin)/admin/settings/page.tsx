"use client";

import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  Settings,
  Key,
  Lock,
  Eye,
  EyeOff,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Save,
  RotateCcw,
  Sparkles,
  Cpu,
  Radio,
  Activity,
  HardDrive,
  Info,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  Zap,
  Sliders,
  ExternalLink,
  ChevronRight,
  Filter,
  RefreshCw,
  BellRing,
  HelpCircle,
  X,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";

// ─── Section Filter Tabs ──────────────────────────────────────────────────────

type SettingsSection = "ALL" | "SECURITY" | "ALERTS" | "SYSTEM";

export default function AdminSettingsPage() {
  const { telemetry, connectionStatus, deviceOnline } = useSystemStore();
  const { addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ── Core Preserved States ──
  const [apiKey, setApiKey] = useState<string>("reckonbot-secret-key-2026");
  const [savedApiKey, setSavedApiKey] = useState<string>(
    "reckonbot-secret-key-2026",
  );
  const [audioAlarms, setAudioAlarms] = useState<boolean>(true);
  const [savedAudioAlarms, setSavedAudioAlarms] = useState<boolean>(true);

  // ── UI / Interaction States ──
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<SettingsSection>("ALL");
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isTestingAudio, setIsTestingAudio] = useState<boolean>(false);

  const securityInputRef = useRef<HTMLInputElement>(null);

  // ── Change Detection ──
  const hasChanges = useMemo(() => {
    return apiKey !== savedApiKey || audioAlarms !== savedAudioAlarms;
  }, [apiKey, savedApiKey, audioAlarms, savedAudioAlarms]);

  const changedCount = useMemo(() => {
    let count = 0;
    if (apiKey !== savedApiKey) count++;
    if (audioAlarms !== savedAudioAlarms) count++;
    return count;
  }, [apiKey, savedApiKey, audioAlarms, savedAudioAlarms]);

  // ── Copy API Key to Clipboard ──
  const handleCopyApiKey = useCallback(() => {
    navigator.clipboard.writeText(apiKey);
    setCopiedKey(true);
    addToast({
      title: "API KEY COPIED TO CLIPBOARD",
      message:
        "Credential copied. Paste into ESP32 protocol.h or backend .env.",
      severity: "info",
    });
    setTimeout(() => setCopiedKey(false), 2000);
  }, [apiKey, addToast]);

  // ── Save & Apply Preferences ──
  const handleApplyChanges = useCallback(async () => {
    setIsSaving(true);
    setSaveNotice(null);

    // Simulate saving settings to local state and notifying the gateway
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      setSavedApiKey(apiKey);
      setSavedAudioAlarms(audioAlarms);
      setIsSaving(false);
      setSaveNotice("✓ System preferences and device credentials updated.");

      addToast({
        title: "PREFERENCES APPLIED",
        message:
          "Application controls and edge security configurations synchronized.",
        severity: "success",
      });

      setTimeout(() => setSaveNotice(null), 3500);
    } catch {
      setIsSaving(false);
    }
  }, [apiKey, audioAlarms, addToast]);

  // ── Revert Changes ──
  const handleRevertChanges = useCallback(() => {
    setApiKey(savedApiKey);
    setAudioAlarms(savedAudioAlarms);
    addToast({
      title: "CHANGES REVERTED",
      message: "Restored controls to previously saved configuration.",
      severity: "info",
    });
  }, [savedApiKey, savedAudioAlarms, addToast]);

  // ── Web Audio Chime Synthesizer for Audio Alarm Preview ──
  const handleTestAudioChime = useCallback(() => {
    if (!audioAlarms) {
      addToast({
        title: "AUDIO ALARMS MUTED",
        message: "Enable audio alarm chimes to test sound notification output.",
        severity: "warning",
      });
      return;
    }

    setIsTestingAudio(true);
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 tone
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.25); // Sweep down

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch {
      // Audio context unavailable or blocked by browser policy
    }

    setTimeout(() => setIsTestingAudio(false), 400);
  }, [audioAlarms, addToast]);

  const isKeyConfigured = Boolean(apiKey.trim().length > 0);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full font-sans pb-12 select-none">
      {/* ═════════════════════════════════════════════════════════════════════
          1. SYSTEM CONTROL HEADER (Subsystem Identity & Save/Apply Action)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-sm">
            <Settings className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                System Control &amp; Preferences Center
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                {selectedRobotId} // CONFIG
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span>Edge Authentication</span>
              <span className="text-slate-600">•</span>
              <span>Operator Audio Alerting</span>
              <span className="text-slate-600">•</span>
              <span
                className={`font-bold flex items-center gap-1 ${
                  hasChanges ? "text-amber-400" : "text-emerald-400"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    hasChanges ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
                  }`}
                />
                {hasChanges
                  ? `${changedCount} UNSAVED MODIFICATION(S)`
                  : "SYSTEM CONFIGURED & ACTIVE"}
              </span>
            </p>
          </div>
        </div>

        {/* Global Save & Apply Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          {hasChanges && (
            <button
              type="button"
              onClick={handleRevertChanges}
              className="px-3.5 py-2 rounded-2xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Discard all pending changes"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>DISCARD</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleApplyChanges}
            disabled={isSaving || !hasChanges}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-xs shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed ${
              hasChanges
                ? "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/40 animate-pulse"
                : "bg-slate-800 text-slate-500 border border-slate-700 opacity-60"
            }`}
          >
            {isSaving ? (
              <Activity className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Save className="w-4 h-4 text-white" />
            )}
            <span>
              {isSaving
                ? "SAVING PREFERENCES..."
                : hasChanges
                  ? `APPLY CHANGES (${changedCount})`
                  : "ALL PREFERENCES SAVED"}
            </span>
          </button>
        </div>
      </div>

      {/* Save Confirmation Notification Banner */}
      {saveNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 font-mono text-xs flex items-center justify-between animate-fadeIn shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{saveNotice}</span>
          </div>
          <button
            onClick={() => setSaveNotice(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. SETTINGS STATUS OVERVIEW BAR (3 Clickable Summary KPI Blocks)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        {/* Metric 1: Device Auth State */}
        <button
          type="button"
          onClick={() => {
            setActiveSection("SECURITY");
            setTimeout(() => securityInputRef.current?.focus(), 100);
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            activeSection === "SECURITY"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md ring-2 ring-blue-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-blue-400 font-bold">1. EDGE DEVICE AUTH</span>
            <Key className="w-3.5 h-3.5 text-blue-400" />
          </span>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-1.5">
            {isKeyConfigured ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" /> CONFIGURED
              </span>
            ) : (
              <span className="text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5" /> KEY REQUIRED
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-500">
            ESP32 protocol.h PSK Validation
          </span>
        </button>

        {/* Metric 2: Audio Safety Alerts State */}
        <button
          type="button"
          onClick={() => setActiveSection("ALERTS")}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            activeSection === "ALERTS"
              ? "bg-amber-950/40 border-amber-500 text-amber-300 shadow-md ring-2 ring-amber-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-amber-400 font-bold">
              2. OPERATOR AUDIO ALARMS
            </span>
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
          </span>
          <div className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-1.5">
            {audioAlarms ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" /> ENABLED
              </span>
            ) : (
              <span className="text-slate-400 flex items-center gap-1.5">
                <VolumeX className="w-5 h-5 text-slate-500" /> MUTED
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-500">
            Auto-Brake &amp; Geofence Chimes
          </span>
        </button>

        {/* Metric 3: Active Preference Count */}
        <button
          type="button"
          onClick={() => setActiveSection("ALL")}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            activeSection === "ALL"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md ring-2 ring-blue-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>ACTIVE MODULES</span>
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-indigo-400 tracking-tight">
            02 ACTIVE
          </div>
          <span className="text-[10px] text-slate-500">
            Security &amp; Operator Experience
          </span>
        </button>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          3. MAIN 8-COLS SETTINGS WORKSPACE & 4-COLS ARCHITECTURE CONTEXT
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT REGION: 8-COLS SETTINGS CONFIGURATION CARDS ── */}
        <div className="lg:col-span-8 flex flex-col gap-4 font-mono text-xs">
          {/* Section Filter Toolbar */}
          <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-blue-400" /> SECTION:
              </span>
              {(["ALL", "SECURITY", "ALERTS", "SYSTEM"] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setActiveSection(sec)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer border text-[11px] ${
                    activeSection === sec
                      ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 hover:text-white"
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <span className="text-[10px] text-slate-500 hidden sm:inline">
              ReckonBot V2X Preferences
            </span>
          </div>

          {/* ── CARD 1: EDGE DEVICE SECURITY & API KEY ── */}
          {(activeSection === "ALL" || activeSection === "SECURITY") && (
            <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      Edge Microcontroller Authentication (PSK)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Pre-shared key matched against{" "}
                      <code className="text-blue-300 font-mono">
                        DEVICE_API_KEY
                      </code>{" "}
                      in ESP32 C++ firmware (
                      <code className="text-slate-300 font-mono">
                        protocol.h
                      </code>
                      ).
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border uppercase ${
                    isKeyConfigured
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                  }`}
                >
                  {isKeyConfigured ? "KEY ACTIVE" : "KEY REQUIRED"}
                </span>
              </div>

              {/* API Key Input with Masking, Visibility Toggle & Copy Controls */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <label
                    htmlFor="apiKeyInput"
                    className="font-bold text-slate-300 uppercase"
                  >
                    Configured Ingestion Secret Key:
                  </label>
                  {apiKey !== savedApiKey && (
                    <span className="text-amber-400 font-bold text-[10px]">
                      ● UNSAVED SECURITY MODIFICATION
                    </span>
                  )}
                </div>

                <div className="relative flex items-center">
                  <input
                    ref={securityInputRef}
                    id="apiKeyInput"
                    type={showApiKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter edge device pre-shared key..."
                    autoComplete="off"
                    className={`w-full py-3 pl-4 pr-24 bg-slate-950 border rounded-2xl text-xs font-mono text-white focus:outline-none focus:border-blue-500 transition-colors shadow-inner ${
                      !isKeyConfigured
                        ? "border-rose-500/50"
                        : "border-slate-700"
                    }`}
                  />

                  {/* Right Actions inside Input: Show/Hide & Copy */}
                  <div className="absolute right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                      title={
                        showApiKey
                          ? "Hide credential"
                          : "Show plain text credential"
                      }
                      aria-label={
                        showApiKey ? "Hide credential" : "Show credential"
                      }
                    >
                      {showApiKey ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyApiKey}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                      title="Copy API key to clipboard"
                      aria-label="Copy API key to clipboard"
                    >
                      {copiedKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {!isKeyConfigured && (
                  <p className="text-[11px] text-rose-400 font-sans flex items-center gap-1 mt-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Warning: Empty API
                    key will reject incoming ESP32 HTTP POST telemetry frames.
                  </p>
                )}
              </div>

              {/* Technical Notice Box */}
              <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-start gap-2.5 text-[11px] text-slate-300 font-sans leading-relaxed">
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white font-mono">
                    Edge Ingestion Header:
                  </strong>{" "}
                  The ESP32 firmware includes{" "}
                  <code className="text-blue-300 font-mono">
                    X-API-Key: {showApiKey ? apiKey : "••••••••"}
                  </code>{" "}
                  on all 500ms telemetry packets dispatched to{" "}
                  <code className="text-slate-300 font-mono">
                    /api/bot1/telemetry
                  </code>
                  .
                </div>
              </div>
            </div>
          )}

          {/* ── CARD 2: OPERATOR AUDIO SAFETY ALERTS & CHIMES ── */}
          {(activeSection === "ALL" || activeSection === "ALERTS") && (
            <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              {/* Header */}
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      Operator Auditory Safety Alarm Chimes
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Auditory synthesized alerts dispatched to the operator
                      cockpit on safety state transitions.
                    </p>
                  </div>
                </div>

                {/* Primary Toggle Switch */}
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioAlarms}
                    onChange={(e) => setAudioAlarms(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 border border-slate-700" />
                </label>
              </div>

              {/* Status Explanation & Sound Test Action */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div>
                  <div className="font-bold text-white text-xs flex items-center gap-2">
                    <span>Alarm Chimes State:</span>
                    <strong
                      className={
                        audioAlarms ? "text-emerald-400" : "text-slate-500"
                      }
                    >
                      {audioAlarms ? "● ENABLED" : "○ MUTED"}
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                    Synthesizes audio alerts when ultrasonic auto-braking
                    (&lt;20cm) or geofence quiet zone violations occur.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleTestAudioChime}
                  disabled={!audioAlarms || isTestingAudio}
                  className={`px-3.5 py-2 rounded-xl border font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:cursor-not-allowed ${
                    audioAlarms
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 active:scale-95"
                      : "bg-slate-900 border-slate-800 text-slate-600 opacity-50"
                  }`}
                  title="Test synthesized audio chime in browser"
                >
                  <BellRing
                    className={`w-3.5 h-3.5 ${isTestingAudio ? "animate-bounce text-amber-400" : ""}`}
                  />
                  <span>
                    {isTestingAudio ? "PLAYING CHIME..." : "TEST ALARM CHIME"}
                  </span>
                </button>
              </div>

              {/* Specific Trigger Events List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between">
                  <span className="text-slate-300">
                    Ultrasonic Auto-Brake (&lt;20cm):
                  </span>
                  <strong className="text-emerald-400">CHIME ARMED</strong>
                </div>

                <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between">
                  <span className="text-slate-300">
                    Geofence Quiet Zone Breach:
                  </span>
                  <strong className="text-emerald-400">CHIME ARMED</strong>
                </div>
              </div>
            </div>
          )}

          {/* ── CARD 3: SYSTEM HARDWARE & COMMS INFRASTRUCTURE ── */}
          {(activeSection === "ALL" || activeSection === "SYSTEM") && (
            <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      Microcontroller Communication Standard
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Firmware protocols, FreeRTOS rates, and stream socket
                      settings for {selectedRobotId}.
                    </p>
                  </div>
                </div>

                <span className="text-indigo-400 font-bold text-xs bg-indigo-950/40 border border-indigo-500/30 px-2.5 py-1 rounded-xl">
                  10Hz STREAM
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Drive Controller MCU:
                  </span>
                  <div className="font-bold text-white">
                    ESP32-WROOM-32 (192.168.1.50:80)
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">
                    Edge Vision Streamer:
                  </span>
                  <div className="font-bold text-white">
                    ESP32-CAM Port 81 MJPEG (192.168.1.51:81)
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT REGION: 4-COLS ARCHITECTURE & SECURITY CONTEXT ── */}
        <div className="lg:col-span-4 flex flex-col gap-4 font-mono text-xs">
          {/* CARD 1: SECURITY ARCHITECTURE RELATIONSHIP DIAGRAM */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <span className="font-bold text-white uppercase flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-blue-400" /> Security
                Interconnect Flow
              </span>
              <span className="text-[10px] text-slate-400">PSK Model</span>
            </div>

            {/* Architecture Block Flow */}
            <div className="space-y-2 text-center text-xs">
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="text-white font-bold">
                  Web Cockpit / Frontend
                </div>
                <div className="text-[10px] text-slate-400">
                  Next.js 16 + React 19 Client
                </div>
              </div>

              <div className="text-blue-400 font-bold text-xs py-0.5">
                ↓ REST / WebSocket Link
              </div>

              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-blue-500/40 text-blue-300">
                <div className="font-bold text-[var(--sys-text-primary)]">
                  Express 5 Telemetry Gateway
                </div>
                <div className="text-[10px] text-[var(--sys-text-secondary)]">
                  Validates `X-API-Key: DEVICE_API_KEY`
                </div>
              </div>

              <div className="text-[var(--sys-accent)] font-bold text-xs py-0.5">
                ↓ Direct Wi-Fi HTTP POST (500ms)
              </div>

              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-emerald-500/40 text-emerald-500">
                <div className="font-bold text-[var(--sys-text-primary)]">
                  ESP32 DevKit Controller
                </div>
                <div className="text-[10px] text-emerald-500">
                  C++ FreeRTOS Driver Loop
                </div>
              </div>
            </div>
          </div>

          {/* CARD 2: ACOUSTIC & HORN SUPPRESSION POLICY */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-[var(--sys-text-primary)] uppercase flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-amber-500" /> Acoustic Horn
              Policy Interlock
            </span>

            <p className="text-[11px] text-[var(--sys-text-secondary)] font-sans leading-relaxed">
              When the vehicle crosses within R &le; 15.0m of a quiet
              zone, the ESP32 hardware buzzer state machine physically
              suppresses the continuous horn tone and emits 3 rapid warning
              beeps (
              <code className="text-amber-500 font-mono">BZ_BLOCKED</code>).
            </p>

            <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">NORMAL ZONE:</span>
                <strong className="text-emerald-500">HORN ALLOWED</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--sys-text-secondary)]">QUIET ZONE:</span>
                <strong className="text-rose-500">
                  HORN BLOCKED (BZ_BLOCKED)
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
