"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Bot,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
  Bell,
  ArrowRight,
  Sparkles,
  Eye,
  Shield,
  Cpu,
  Activity,
  CheckCircle2,
  AlertTriangle,
  User,
  LogOut,
  Search,
  Gamepad2,
  Tv,
  FileSpreadsheet,
  HardDrive,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";

// ─── Motion Variants & Transitions ────────────────────────────────────────────

const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.97,
    transition: { duration: 0.16, ease: "easeIn" },
  },
};

const popoverVariants: Variants = {
  hidden: { opacity: 0, y: 6, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.18, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: 4,
    scale: 0.98,
    transition: { duration: 0.12, ease: "easeIn" },
  },
};

const staggerChildren: Variants = {
  visible: { transition: { staggerChildren: 0.04 } },
};

const itemFadeUp: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
};

const commandModalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -8,
    transition: { duration: 0.15, ease: "easeIn" },
  },
};

// ─── Navigation & Technical Specs Data ─────────────────────────────────────────

const NAVIGATION_ITEMS = [
  { id: "home", label: "Home", href: "/" },
  { id: "platform", label: "Platform", hasMegaMenu: true },
  { id: "demo", label: "Live Demo", href: "/admin/live" },
  { id: "docs", label: "Docs", href: "/documentation" },
  { id: "pricing", label: "Pricing", href: "#pricing" },
];

const ARCHITECTURE_FLOW_NODES = [
  {
    label: "ESP32-CAM",
    sub: "OV2640 VGA",
    color:
      "text-[var(--sys-accent)] border-[var(--sys-accent)]/30 bg-[var(--sys-accent)]/10",
  },
  {
    label: "YOLOv8n AI",
    sub: "FastAPI Guard",
    color:
      "text-[var(--color-accent-violet)] border-[var(--color-accent-violet)]/30 bg-[var(--color-accent-violet)]/10",
  },
  {
    label: "Decision",
    sub: "< 0.5m E-Stop",
    color:
      "text-[var(--sys-error)] border-[var(--sys-error)]/30 bg-[var(--sys-error)]/10",
  },
  {
    label: "Drive MCU",
    sub: "FreeRTOS PWM",
    color:
      "text-[var(--sys-success)] border-[var(--sys-success)]/30 bg-[var(--sys-success)]/10",
  },
];

const MEGA_MENU_CAPABILITIES = [
  {
    icon: Eye,
    title: "YOLOv8 Vision & Depth",
    desc: "VGA 640x480 frame ingestion, 8-class detection, and monocular trigonometric depth.",
    badge: "FastAPI / ONNX",
    color:
      "bg-[var(--sys-accent)]/15 text-[var(--sys-accent)] border-[var(--sys-accent)]/30",
    href: "/admin/vision",
  },
  {
    icon: Shield,
    title: "Haversine Geofence Guard",
    desc: "Autonomous speed throttling to 100 PWM and acoustic quiet-zone suppression.",
    badge: "GPS Geodesic",
    color:
      "bg-[var(--sys-success)]/15 text-[var(--sys-success)] border-[var(--sys-success)]/30",
    href: "/admin/geofence",
  },
  {
    icon: Cpu,
    title: "Dual-Node ESP32 Kinematics",
    desc: "Dedicated FreeRTOS drive node and decoupled Port 81 MJPEG video streamer.",
    badge: "Dual Xtensa",
    color:
      "bg-[var(--sys-warning)]/15 text-[var(--sys-warning)] border-[var(--sys-warning)]/30",
    href: "/admin/devices",
  },
  {
    icon: Activity,
    title: "10Hz Telemetry Broker",
    desc: "Real-time SSE event pipeline, ultrasonic echo timing, and Firestore audit logs.",
    badge: "Express 5 / SSE",
    color:
      "bg-[var(--sys-error)]/15 text-[var(--sys-error)] border-[var(--sys-error)]/30",
    href: "/admin/telemetry",
  },
];

const SEARCHABLE_ACTIONS = [
  {
    title: "Dashboard HUD",
    category: "Command",
    href: "/admin",
    icon: Activity,
    shortcut: "D",
  },
  {
    title: "Teleoperation Cockpit",
    category: "Control",
    href: "/admin/control",
    icon: Gamepad2,
    shortcut: "C",
  },
  {
    title: "Live Multiview (Cam + GPS)",
    category: "Surveillance",
    href: "/admin/live",
    icon: Tv,
    shortcut: "L",
  },
  {
    title: "Vision & AI Detection",
    category: "Perception",
    href: "/admin/vision",
    icon: Eye,
  },
  {
    title: "GPS Tracking & Geofence Map",
    category: "Navigation",
    href: "/admin/location",
    icon: MapPin,
  },
  {
    title: "Geofence Perimeter Editor",
    category: "Safety",
    href: "/admin/geofence",
    icon: Shield,
  },
  {
    title: "Hardware Sensor Lab",
    category: "Diagnostics",
    href: "/admin/telemetry",
    icon: Cpu,
  },
  {
    title: "Device Topology & OTA",
    category: "System",
    href: "/admin/devices",
    icon: HardDrive,
  },
  {
    title: "Compliance & Report Exporter",
    category: "Audit",
    href: "/admin/reports",
    icon: FileSpreadsheet,
  },
  {
    title: "Architecture Blueprint",
    category: "Documentation",
    href: "/architecture",
    icon: ExternalLink,
  },
  {
    title: "System Documentation",
    category: "Documentation",
    href: "/documentation",
    icon: ExternalLink,
  },
];

const NOTIFICATIONS = [
  {
    id: "1",
    icon: CheckCircle2,
    color: "text-[var(--sys-success)]",
    title: "Dual-Node Bridge Synchronized",
    message: "ESP32 DevKit and Port 81 MJPEG nodes connected on subnet.",
    time: "Just now",
  },
  {
    id: "2",
    icon: AlertTriangle,
    color: "text-[var(--sys-warning)]",
    title: "Geofence Proximity Active",
    message: "Haversine engine tracking rover relative to Quiet Zone Alpha.",
    time: "2m ago",
  },
];

// ─── Sub-Components ───────────────────────────────────────────────────────────

function LogoGlow() {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) return null;

  return (
    <motion.div
      className="absolute inset-0 rounded-2xl pointer-events-none opacity-40"
      style={{
        background:
          "radial-gradient(circle, var(--sys-accent) 0%, transparent 70%)",
      }}
      animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.6, 0.3] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <motion.div
      className="absolute bottom-0 left-0 right-0 h-[1.5px] origin-left rounded-b-full bg-[var(--sys-accent)] z-50 opacity-90"
      style={{ scaleX }}
    />
  );
}

// ─── Main HeaderBar Component ─────────────────────────────────────────────────

export function HeaderBar() {
  const router = useRouter();
  const pathname = usePathname();

  // Stores
  const {
    user,
    isAuthenticated,
    theme,
    setTheme,
    logout,
    isSearchOpen,
    setSearchOpen,
  } = useAuthStore();
  const { connectionStatus, telemetry, deviceOnline } = useSystemStore();
  const { isAutoBrakeActive } = useAlertStore();

  // Local UI State
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<
    "megamenu" | "notifications" | "profile" | "safetyPopover" | null
  >(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Command Palette State
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteIndex, setPaletteIndex] = useState(0);

  const navRef = useRef<HTMLElement>(null);
  const overlayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Track scroll position for compacting navbar
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global Click Outside Listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveOverlay(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Dismiss overlays & drawer on route changes
  useEffect(() => {
    setActiveOverlay(null);
    setMobileDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname, setSearchOpen]);

  // Global Keyboard Shortcuts (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
        setPaletteQuery("");
        setPaletteIndex(0);
      }
      if (e.key === "Escape") {
        setActiveOverlay(null);
        setSearchOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  // Focus Command Search Input on open
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isSearchOpen]);

  const openOverlay = (name: typeof activeOverlay) => {
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setActiveOverlay(name);
  };

  const closeOverlay = () => {
    overlayTimerRef.current = setTimeout(() => {
      setActiveOverlay(null);
    }, 160);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  // Filtered Command Actions
  const filteredActions = useMemo(() => {
    if (!paletteQuery.trim()) return SEARCHABLE_ACTIONS;
    return SEARCHABLE_ACTIONS.filter(
      (a) =>
        a.title.toLowerCase().includes(paletteQuery.toLowerCase()) ||
        a.category.toLowerCase().includes(paletteQuery.toLowerCase()),
    );
  }, [paletteQuery]);

  const handlePaletteSelect = (href: string) => {
    setSearchOpen(false);
    router.push(href);
  };

  // Derive genuine real-time indicators from existing store
  const isOnline = connectionStatus === "connected" && deviceOnline;
  const isConnecting = connectionStatus === "connecting";
  const isGeofenceRestricted =
    telemetry?.geofence.insideRestrictedZone ?? false;
  const ultrasonicDistance = telemetry?.ultrasonic.distanceCm;

  const username = user?.name || "Operator";

  return (
    <>
      <motion.header
        ref={navRef}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-3 inset-x-0 z-[400] px-3 sm:px-6 lg:px-8 pointer-events-none"
      >
        <nav
          className={`mx-auto max-w-[1440px] pointer-events-auto transition-all duration-300 relative flex items-center justify-between px-4 sm:px-6 rounded-2xl sm:rounded-full border ${
            isScrolled ? "h-14 sm:h-15" : "h-16 sm:h-[70px]"
          } bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] shadow-lg`}
        >
          {/* Subtle Scanning HUD ambient border line */}
          <div className="absolute inset-0 rounded-2xl sm:rounded-full pointer-events-none border border-[var(--sys-accent)]/15" />

          <ScrollProgressBar />

          {/* ── 1. Left Side: Brand Logo ── */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 sm:gap-3 group select-none cursor-pointer"
              onClick={() => setActiveOverlay(null)}
            >
              <div className="relative w-8.5 h-8.5 sm:w-9.5 sm:h-9.5 rounded-xl flex items-center justify-center bg-[var(--sys-accent)] text-white font-bold shadow-md transition-transform duration-200 group-hover:scale-105">
                <LogoGlow />
                <Bot className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white relative z-10" />
              </div>
              <div className="flex flex-col leading-none">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--sys-text-primary)]">
                    ReckonBot
                  </span>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[var(--sys-accent)]/15 border border-[var(--sys-accent)]/30 text-[var(--sys-accent)] uppercase tracking-widest hidden xs:inline-block">
                    V2X
                  </span>
                </div>
                <span className="text-[9px] sm:text-[10px] font-mono text-[var(--sys-text-secondary)] font-semibold tracking-wider mt-0.5">
                  MISSION CONTROL
                </span>
              </div>
            </Link>
          </div>

          {/* ── 2. Center Navigation Links with LayoutID Animated Indicator ── */}
          <div
            className="hidden lg:flex items-center gap-1 xl:gap-2 text-xs font-semibold text-[var(--sys-text-secondary)]"
            onMouseLeave={() => setHoveredNavId(null)}
          >
            {NAVIGATION_ITEMS.map((item) => {
              const isActive = item.href ? pathname === item.href : false;
              const isHovered = hoveredNavId === item.id;

              if (item.hasMegaMenu) {
                return (
                  <div
                    key={item.id}
                    className="relative py-2"
                    onMouseEnter={() => {
                      setHoveredNavId(item.id);
                      openOverlay("megamenu");
                    }}
                    onMouseLeave={closeOverlay}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        activeOverlay === "megamenu"
                          ? setActiveOverlay(null)
                          : openOverlay("megamenu")
                      }
                      className={`relative px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer text-xs font-semibold ${
                        activeOverlay === "megamenu"
                          ? "text-[var(--sys-accent)] font-bold"
                          : "hover:text-[var(--sys-text-primary)]"
                      }`}
                      aria-expanded={activeOverlay === "megamenu"}
                    >
                      {/* Smooth Hover/Active pill background */}
                      {(isHovered || activeOverlay === "megamenu") && (
                        <motion.div
                          layoutId="navPill"
                          className="absolute inset-0 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] -z-10"
                          transition={{
                            duration: 0.22,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      )}
                      <span>{item.label}</span>
                      <motion.span
                        animate={{
                          rotate: activeOverlay === "megamenu" ? 180 : 0,
                        }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                      </motion.span>
                    </button>

                    {/* ── Platform Mega Menu: Futuristic V2X Architecture Panel ── */}
                    <AnimatePresence>
                      {activeOverlay === "megamenu" && (
                        <motion.div
                          variants={dropdownVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          onMouseEnter={() => openOverlay("megamenu")}
                          onMouseLeave={closeOverlay}
                          className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[560px] z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-2xl shadow-2xl p-4 overflow-hidden"
                        >
                          {/* Mega Menu Header */}
                          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--sys-border)] px-1">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[var(--sys-accent)]" />
                              <span className="text-xs font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-wider">
                                V2X Autonomous Topology
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                              5-Tier Distributed Stack
                            </span>
                          </div>

                          {/* Architecture Pipeline Flow Representation */}
                          <div className="mb-3 p-2.5 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono">
                            {ARCHITECTURE_FLOW_NODES.map((node, idx) => (
                              <React.Fragment key={node.label}>
                                <div
                                  className={`flex flex-col items-center px-2 py-1 rounded-lg border ${node.color}`}
                                >
                                  <span className="font-bold">
                                    {node.label}
                                  </span>
                                  <span className="text-[9px] opacity-75">
                                    {node.sub}
                                  </span>
                                </div>
                                {idx < ARCHITECTURE_FLOW_NODES.length - 1 && (
                                  <span className="text-[var(--sys-text-secondary)] font-bold">
                                    →
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>

                          {/* 4 Core Architecture Cards */}
                          <motion.div
                            variants={staggerChildren}
                            initial="hidden"
                            animate="visible"
                            className="grid grid-cols-2 gap-2.5"
                          >
                            {MEGA_MENU_CAPABILITIES.map((cap) => {
                              const Icon = cap.icon;
                              return (
                                <motion.div
                                  key={cap.title}
                                  variants={itemFadeUp}
                                >
                                  <Link
                                    href={cap.href}
                                    onClick={() => setActiveOverlay(null)}
                                    className="flex flex-col gap-1.5 p-3 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)]/60 hover:bg-[var(--sys-bg-tertiary)] hover:border-[var(--sys-accent)]/40 transition-all group"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <div
                                          className={`w-6 h-6 rounded-lg flex items-center justify-center border ${cap.color}`}
                                        >
                                          <Icon className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="text-xs font-bold text-[var(--sys-text-primary)] group-hover:text-[var(--sys-accent)] transition-colors">
                                          {cap.title}
                                        </span>
                                      </div>
                                    </div>
                                    <p className="text-[11px] text-[var(--sys-text-secondary)] leading-relaxed line-clamp-2">
                                      {cap.desc}
                                    </p>
                                    <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] mt-0.5">
                                      {cap.badge}
                                    </span>
                                  </Link>
                                </motion.div>
                              );
                            })}
                          </motion.div>

                          {/* Footer Documentation Link */}
                          <div className="mt-3 pt-3 border-t border-[var(--sys-border)] px-1 flex items-center justify-between text-xs font-mono">
                            <span className="text-[var(--sys-text-secondary)] text-[11px]">
                              Deterministic Multi-Layer Safety
                            </span>
                            <Link
                              href="/architecture"
                              onClick={() => setActiveOverlay(null)}
                              className="flex items-center gap-1 text-[11px] font-bold text-[var(--sys-accent)] hover:text-[var(--sys-accent-light)]"
                            >
                              Explore Architecture{" "}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              // Standard Link Navigation Items (Home, Live Demo, Docs, Pricing)
              return (
                <div
                  key={item.id}
                  className="relative py-2"
                  onMouseEnter={() => setHoveredNavId(item.id)}
                >
                  <Link
                    href={item.href || "#"}
                    className={`relative px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer text-xs font-semibold ${
                      isActive
                        ? "text-[var(--sys-accent)] font-bold"
                        : "hover:text-[var(--sys-text-primary)]"
                    }`}
                  >
                    {isHovered && (
                      <motion.div
                        layoutId="navPill"
                        className="absolute inset-0 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] -z-10"
                        transition={{
                          duration: 0.22,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    )}

                    <span>{item.label}</span>

                    {/* Live Demo Status Pill */}
                    {item.id === "demo" && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isOnline
                            ? "bg-[var(--sys-success)] animate-pulse"
                            : isConnecting
                              ? "bg-[var(--sys-warning)] animate-ping"
                              : "bg-[var(--sys-text-secondary)]"
                        }`}
                        title={
                          isOnline
                            ? "Live Rover Stream Connected"
                            : isConnecting
                              ? "Connecting to Telemetry Gateway..."
                              : "Standby / Simulator Mode"
                        }
                      />
                    )}

                    {/* Active Route underline indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="activeIndicator"
                        className="absolute -bottom-1 inset-x-3 h-[2px] bg-[var(--sys-accent)] rounded-full"
                        transition={{
                          duration: 0.24,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    )}
                  </Link>
                </div>
              );
            })}
          </div>

          {/* ── 3. Right Side: Technical Status Cluster & Controls ── */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Technical Chip: Safety Guard State Indicator */}
            <div
              className="relative hidden 2xl:block"
              onMouseEnter={() => openOverlay("safetyPopover")}
              onMouseLeave={closeOverlay}
            >
              <button
                type="button"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isAutoBrakeActive
                    ? "bg-[var(--sys-error)]/20 border-[var(--sys-error)]/50 text-[var(--sys-error)] animate-pulse"
                    : isGeofenceRestricted
                      ? "bg-[var(--sys-warning)]/20 border-[var(--sys-warning)]/50 text-[var(--sys-warning)]"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-success)]"
                }`}
              >
                <Shield className="w-3 h-3" />
                <span>
                  {isAutoBrakeActive
                    ? "E-STOP"
                    : isGeofenceRestricted
                      ? "THROTTLED"
                      : "GUARD ON"}
                </span>
              </button>

              <AnimatePresence>
                {activeOverlay === "safetyPopover" && (
                  <motion.div
                    variants={popoverVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 top-full mt-2 w-60 z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-xl shadow-xl p-2.5 font-mono text-[11px]"
                  >
                    <div className="font-bold text-[var(--sys-text-primary)] pb-1 border-b border-[var(--sys-border)]">
                      SAFETY INTERLOCKS
                    </div>
                    <div className="mt-1.5 space-y-1 text-[var(--sys-text-secondary)] text-[10px]">
                      <div className="flex justify-between">
                        <span>ULTRASONIC:</span>
                        <strong
                          className={
                            ultrasonicDistance && ultrasonicDistance < 20
                              ? "text-[var(--sys-error)]"
                              : "text-[var(--sys-success)]"
                          }
                        >
                          {ultrasonicDistance !== undefined
                            ? `${ultrasonicDistance}cm`
                            : "ARMED (<20cm)"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>GEOFENCE:</span>
                        <strong
                          className={
                            isGeofenceRestricted
                              ? "text-[var(--sys-warning)]"
                              : "text-[var(--sys-success)]"
                          }
                        >
                          {isGeofenceRestricted
                            ? "RESTRICTED (100 PWM)"
                            : "PERIMETER CLEAR"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>AI COLLISION:</span>
                        <strong className="text-[var(--sys-text-primary)]">
                          AUTO-BRAKE (&le;0.5m)
                        </strong>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quick Command Search Trigger Button (Cmd+K) */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                setPaletteQuery("");
                setPaletteIndex(0);
              }}
              className="h-8.5 px-2.5 sm:px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer flex items-center gap-2 text-xs"
              title="Open Command Palette (Ctrl+K or ⌘K)"
              aria-label="Search and command palette"
            >
              <Search className="w-3.5 h-3.5 text-[var(--sys-text-secondary)]" />
              <span className="hidden md:inline font-normal text-[var(--sys-text-secondary)] text-[11px]">
                Command...
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded text-[var(--sys-text-secondary)]">
                ⌘K
              </kbd>
            </button>

            {/* Theme Toggle Button */}
            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                className="w-8.5 h-8.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-colors cursor-pointer flex items-center justify-center shadow-xs"
                title={`Switch to ${theme === "light" ? "Dark" : "Light"} mode`}
                aria-label="Toggle Light and Dark Mode"
              >
                {theme === "light" ? (
                  <Moon className="w-3.5 h-3.5 text-[var(--sys-text-primary)]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[var(--sys-warning)]" />
                )}
              </button>
            )}

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  activeOverlay === "notifications"
                    ? setActiveOverlay(null)
                    : openOverlay("notifications")
                }
                className="w-8.5 h-8.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-colors cursor-pointer relative flex items-center justify-center"
                aria-label="System Notifications"
                aria-expanded={activeOverlay === "notifications"}
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[var(--sys-accent)] text-white font-mono text-[9px] font-bold flex items-center justify-center shadow-xs">
                  2
                </span>
              </button>

              <AnimatePresence>
                {activeOverlay === "notifications" && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 top-full mt-2.5 w-80 z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-2xl shadow-2xl p-3"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--sys-border)]">
                      <span className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
                        System Event Stream
                      </span>
                      <span className="text-[10px] font-mono text-[var(--sys-accent)] font-bold bg-[var(--sys-accent)]/10 border border-[var(--sys-accent)]/30 px-2 py-0.2 rounded-full">
                        Live 10Hz
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {NOTIFICATIONS.map((n) => {
                        const Icon = n.icon;
                        return (
                          <div
                            key={n.id}
                            className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs flex gap-2.5 items-start"
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 mt-0.5 ${n.color}`}
                            />
                            <div>
                              <div className="font-bold text-[var(--sys-text-primary)] text-xs">
                                {n.title}
                              </div>
                              <div className="text-[11px] text-[var(--sys-text-secondary)] leading-tight mt-0.5">
                                {n.message}
                              </div>
                              <div className="text-[9px] font-mono text-[var(--sys-text-secondary)] mt-1">
                                {n.time}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Menu Container */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  activeOverlay === "profile"
                    ? setActiveOverlay(null)
                    : openOverlay("profile")
                }
                className="h-8.5 px-2.5 pl-1.5 flex items-center gap-2 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] cursor-pointer transition-colors"
                aria-label="User Profile Menu"
                aria-expanded={activeOverlay === "profile"}
              >
                <div className="relative w-6 h-6 rounded-lg bg-[var(--sys-accent)] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {username[0]?.toUpperCase() || "O"}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-[var(--sys-bg-primary)] ${
                      isOnline
                        ? "bg-[var(--sys-success)]"
                        : "bg-[var(--sys-text-secondary)]"
                    }`}
                  />
                </div>
                <span className="text-xs font-semibold text-[var(--sys-text-primary)] hidden sm:inline-block">
                  {username}
                </span>
                <ChevronDown className="w-3 h-3 text-[var(--sys-text-secondary)]" />
              </button>

              <AnimatePresence>
                {activeOverlay === "profile" && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 top-full mt-2.5 w-56 z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-2xl shadow-2xl p-2 font-mono text-xs"
                  >
                    <div className="px-3 py-2 border-b border-[var(--sys-border)]">
                      <div className="font-bold text-[var(--sys-text-primary)]">
                        {username}
                      </div>
                      <div className="text-[10px] text-[var(--sys-text-secondary)] truncate">
                        {user?.email || "operator@reckonbot.com"}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 mt-1">
                      <Link
                        href="/admin"
                        onClick={() => setActiveOverlay(null)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-[var(--sys-accent)]" />{" "}
                        Command HUD
                      </Link>
                      <Link
                        href="/admin/control"
                        onClick={() => setActiveOverlay(null)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] transition-colors"
                      >
                        <Gamepad2 className="w-3.5 h-3.5 text-[var(--sys-accent)]" />{" "}
                        Teleop Cockpit
                      </Link>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[var(--sys-error)] hover:bg-[var(--sys-error)]/10 cursor-pointer w-full text-left transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Log Out
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Navigation Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              className="lg:hidden w-8.5 h-8.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] flex items-center justify-center cursor-pointer"
              aria-label="Toggle Navigation Drawer"
            >
              {mobileDrawerOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* ── 4. Mobile Navigation Drawer ── */}
          <AnimatePresence>
            {mobileDrawerOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="lg:hidden absolute top-full inset-x-0 mt-2 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-3xl p-5 flex flex-col gap-4 font-sans text-xs text-[var(--sys-text-primary)] shadow-2xl overflow-hidden"
              >
                {/* Mobile System Status Header */}
                <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)] font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isOnline
                          ? "bg-[var(--sys-success)] animate-pulse"
                          : "bg-[var(--sys-text-secondary)]"
                      }`}
                    />
                    <span className="font-bold text-[var(--sys-text-primary)]">
                      {isOnline ? "SYSTEM ONLINE" : "SIMULATOR ACTIVE"}
                    </span>
                  </div>
                  <span className="text-[var(--sys-text-secondary)]">
                    10Hz Telemetry
                  </span>
                </div>

                {/* Primary Navigation Links */}
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider block px-2">
                    Navigation
                  </span>
                  {NAVIGATION_ITEMS.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href || "/admin/vision"}
                      onClick={() => setMobileDrawerOpen(false)}
                      className="px-3 py-2.5 rounded-xl hover:bg-[var(--sys-bg-tertiary)] hover:text-[var(--sys-text-primary)] flex items-center justify-between text-sm font-semibold transition-colors"
                    >
                      <span>{item.label}</span>
                      {item.id === "demo" && isOnline && (
                        <span className="w-2 h-2 rounded-full bg-[var(--sys-success)] animate-pulse" />
                      )}
                    </Link>
                  ))}
                </div>

                {/* Quick Architecture Links */}
                <div className="space-y-1 pt-2 border-t border-[var(--sys-border)]">
                  <span className="text-[10px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider block px-2">
                    V2X Subsystems
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <Link
                      href="/admin/vision"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-[var(--sys-accent)] flex items-center gap-2"
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--sys-accent)]" />{" "}
                      YOLOv8n
                    </Link>
                    <Link
                      href="/admin/geofence"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-[var(--sys-accent)] flex items-center gap-2"
                    >
                      <Shield className="w-3.5 h-3.5 text-[var(--sys-success)]" />{" "}
                      Geofence
                    </Link>
                  </div>
                </div>

                {/* Mobile Admin Command Button */}
                <div className="pt-2 border-t border-[var(--sys-border)]">
                  <Link
                    href="/login"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[var(--sys-accent)] hover:bg-[var(--sys-accent-light)] text-white font-bold text-xs shadow-lg shadow-[var(--sys-accent)]/20 transition-all cursor-pointer"
                  >
                    <span>Launch Admin Command</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </motion.header>

      {/* ── 5. Global Keyboard Accessible Command Palette Modal ── */}
      <AnimatePresence>
        {isSearchOpen && (
          <div
            className="fixed inset-0 z-[600] flex items-start justify-center pt-20 px-4 bg-black/75"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              variants={commandModalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full max-w-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Search Header Input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--sys-border)]">
                <Search className="w-4 h-4 text-[var(--sys-accent)] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={paletteQuery}
                  onChange={(e) => {
                    setPaletteQuery(e.target.value);
                    setPaletteIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setPaletteIndex((prev) =>
                        prev < filteredActions.length - 1 ? prev + 1 : 0,
                      );
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setPaletteIndex((prev) =>
                        prev > 0 ? prev - 1 : filteredActions.length - 1,
                      );
                    } else if (
                      e.key === "Enter" &&
                      filteredActions[paletteIndex]
                    ) {
                      e.preventDefault();
                      handlePaletteSelect(filteredActions[paletteIndex].href);
                    }
                  }}
                  placeholder="Search telemetry, controls, vision, or specs..."
                  className="flex-1 bg-transparent text-xs sm:text-sm text-[var(--sys-text-primary)] focus:outline-none placeholder:text-[var(--sys-text-secondary)] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 rounded-lg text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Action Results List */}
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredActions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--sys-text-secondary)] font-mono">
                    No matching actions found for &quot;{paletteQuery}&quot;
                  </div>
                ) : (
                  filteredActions.map((item, idx) => {
                    const Icon = item.icon;
                    const isSelected = idx === paletteIndex;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => handlePaletteSelect(item.href)}
                        onMouseEnter={() => setPaletteIndex(idx)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[var(--sys-accent)]/15 border border-[var(--sys-accent)]/40 text-[var(--sys-accent)]"
                            : "text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-transparent"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-2 rounded-lg ${
                              isSelected
                                ? "bg-[var(--sys-accent)]/20 text-[var(--sys-accent)]"
                                : "bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)]"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--sys-text-primary)]">
                              {item.title}
                            </div>
                            <div className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                              {item.category}
                            </div>
                          </div>
                        </div>
                        {item.shortcut && (
                          <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] rounded text-[var(--sys-text-secondary)]">
                            {item.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Palette Footer */}
              <div className="flex items-center justify-between px-4 py-2 bg-[var(--sys-bg-primary)] border-t border-[var(--sys-border)] text-[11px] text-[var(--sys-text-secondary)] font-mono">
                <span>↑↓ Navigate • ↵ Select</span>
                <span>ESC to Close</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default HeaderBar;
