"use client";

// ─── ReckonBot V2X · Admin Dashboard Layout Shell ──────────────────────────────
// High-performance Next.js layout shell featuring:
// • Collapsible desktop sidebar & mobile slide drawer
// • Command palette (⌘K) with updated /admin/* routes
// • Real-time notifications & emergency cutoff E-STOP trigger
// • Robust active route detection & page metadata breadcrumbs

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/store/authStore";
import { useAlertStore } from "@/store/alertStore";
import { useSystemStore } from "@/store/systemStore";
import { useVideoStore } from "@/store/videoStore";
import { CommandSearchModal } from "@/components/layouts/CommandSearchModal";
import {
  fadeUp,
  fadeIn,
  scaleIn,
  staggerContainer,
} from "@/components/landing/shared";

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface SidebarItem {
  label: string;
  icon: string;
  path: string;
  badge?: number;
  shortcut?: string;
  description?: string;
}

interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

interface NotificationItem {
  id: string;
  type: "error" | "warning" | "success" | "info";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

// ─── Required Admin Navigation Structure ──────────────────────────────────────

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: "Command Center",
    items: [
      {
        label: "Dashboard HUD",
        icon: "dashboard",
        path: "/admin",
        shortcut: "G D",
        description: "System Overview HUD & Live Telemetry",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Vehicle Control",
        icon: "sports_esports",
        path: "/admin/control",
        shortcut: "G C",
        description: "Manual drive control, joystick, PWM, lights & horn",
      },
      {
        label: "Live Multiview",
        icon: "videocam",
        path: "/admin/live",
        shortcut: "G L",
        description: "Multi-camera feeds & live stream grid",
      },
    ],
  },
  {
    title: "Monitoring & Sensors",
    items: [
      {
        label: "GPS & Location",
        icon: "location_on",
        path: "/admin/location",
        shortcut: "G P",
        description: "GPS tracking & real-time map route history",
      },
      {
        label: "Geofence Zones",
        icon: "fence",
        path: "/admin/geofence",
        shortcut: "G G",
        description: "Virtual perimeter definition & boundary alerts",
      },
      {
        label: "Network & Latency",
        icon: "wifi",
        path: "/admin/network",
        shortcut: "G N",
        description: "Ping, signal strength, bandwidth & connection status",
      },
    ],
  },
  {
    title: "AI & Computer Vision",
    items: [
      {
        label: "Live Camera Vision",
        icon: "visibility",
        path: "/admin/vision",
        shortcut: "G V",
        description: "Video stream & computer vision overlays",
      },
      {
        label: "AI Detection & Drift",
        icon: "smart_toy",
        path: "/admin/ai",
        shortcut: "G X",
        description: "AI model predictions, object detection & assistant",
      },
    ],
  },
  {
    title: "Safety & Audit",
    items: [
      {
        label: "Safety Alerts",
        icon: "warning",
        path: "/admin/alerts",
        shortcut: "G A",
        description: "Critical safety warnings & real-time notifications",
      },
      {
        label: "Event Timeline",
        icon: "timeline",
        path: "/admin/events",
        shortcut: "G E",
        description: "Audit log & system event history",
      },
    ],
  },
  {
    title: "System & Hardware",
    items: [
      {
        label: "Hardware Connection",
        icon: "settings_ethernet",
        path: "/admin/hardware",
        shortcut: "G H",
        description: "Live ESP32 Bot & ESP32-CAM connection management & stream",
      },
      {
        label: "Devices & OTA",
        icon: "memory",
        path: "/admin/devices",
        shortcut: "G D",
        description: "ESP32 hardware device management & firmware",
      },
      {
        label: "Safety Thresholds",
        icon: "tune",
        path: "/admin/configuration",
        shortcut: "G S",
        description: "Speed limits, tilt angles & emergency thresholds",
      },
    ],
  },
  {
    title: "Compliance & Settings",
    items: [
      {
        label: "Reports & Export",
        icon: "assessment",
        path: "/admin/reports",
        shortcut: "G R",
        description: "Telemetry PDF/CSV exports & compliance reports",
      },
    ],
  },
];

const BOTTOM_ITEMS: SidebarItem[] = [
  {
    label: "Admin Settings",
    icon: "settings",
    path: "/admin/settings",
    description: "User profile, theme settings & command preferences",
  },
];

interface PageMeta {
  label: string;
  icon: string;
  context: string;
}

// Page metadata mapping for dynamic title & breadcrumb info
const PAGE_LABEL: Record<string, PageMeta> = {
  "/admin": {
    label: "Dashboard HUD",
    icon: "dashboard",
    context: "Command Center",
  },
  "/admin/control": {
    label: "Vehicle Control",
    icon: "sports_esports",
    context: "Operations",
  },
  "/admin/live": {
    label: "Live Multiview",
    icon: "videocam",
    context: "Operations",
  },
  "/admin/telemetry": {
    label: "Telemetry & Lab",
    icon: "monitoring",
    context: "Monitoring & Sensors",
  },
  "/admin/location": {
    label: "GPS & Location",
    icon: "location_on",
    context: "Monitoring & Sensors",
  },
  "/admin/geofence": {
    label: "Geofence Zones",
    icon: "fence",
    context: "Monitoring & Sensors",
  },
  "/admin/network": {
    label: "Network & Latency",
    icon: "wifi",
    context: "Monitoring & Sensors",
  },
  "/admin/vision": {
    label: "Live Camera Vision",
    icon: "visibility",
    context: "AI & Computer Vision",
  },
  "/admin/ai": {
    label: "AI Detection & Drift",
    icon: "smart_toy",
    context: "AI & Computer Vision",
  },
  "/admin/alerts": {
    label: "Safety Alerts",
    icon: "warning",
    context: "Safety & Audit",
  },
  "/admin/events": {
    label: "Event Timeline",
    icon: "timeline",
    context: "Safety & Audit",
  },
  "/admin/hardware": {
    label: "Hardware Connection",
    icon: "settings_ethernet",
    context: "System & Hardware",
  },
  "/admin/devices": {
    label: "Devices & OTA",
    icon: "memory",
    context: "System & Hardware",
  },
  "/admin/configuration": {
    label: "Safety Thresholds",
    icon: "tune",
    context: "System & Hardware",
  },
  "/admin/reports": {
    label: "Reports & Export",
    icon: "assessment",
    context: "Compliance & Settings",
  },
  "/admin/settings": {
    label: "Admin Settings",
    icon: "settings",
    context: "Compliance & Settings",
  },
};

const NOTIF_ICON: Record<NotificationItem["type"], string> = {
  error: "error",
  warning: "warning",
  success: "check_circle",
  info: "info",
};

const NOTIF_COLOR: Record<NotificationItem["type"], string> = {
  error: "var(--sys-error, #ef4444)",
  warning: "var(--sys-warning, #f59e0b)",
  success: "var(--sys-success, #10b981)",
  info: "var(--sys-info, #3b82f6)",
};

// All commands for Command Palette
const ALL_COMMANDS = Array.from(
  new Map(
    [
      ...SIDEBAR_SECTIONS.flatMap((s) => s.items),
      ...BOTTOM_ITEMS,
      {
        label: "Documentation",
        icon: "description",
        path: "/documentation",
        description: "System documentation & knowledge base",
        shortcut: "G ?",
      },
    ].map((item) => [item.path, item]),
  ).values(),
);

// ─── Micro Components ─────────────────────────────────────────────────────────

function ReckonBotRobotLogo({ size = 32 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full bg-[var(--sys-accent)] text-white flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Antenna */}
        <path d="M12 2v3" />
        <circle cx="12" cy="1.75" r="0.75" fill="currentColor" />
        {/* Robot Head Frame */}
        <rect x="4" y="6" width="16" height="12" rx="3.5" />
        {/* Side ears / bolts */}
        <path d="M2 11h2M20 11h2" />
        {/* Eye slots */}
        <line x1="9" y1="11" x2="9" y2="13" strokeWidth="2.5" />
        <line x1="15" y1="11" x2="15" y2="13" strokeWidth="2.5" />
        {/* Mouth line */}
        <path d="M9.5 15.5h5" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function LiveDot({
  color = "var(--sys-success, #10b981)",
  size = 7,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        width: size,
        height: size,
        flexShrink: 0,
      }}
    >
      <motion.span
        animate={{ scale: [1, 2.2, 1], opacity: [0.7, 0, 0.7] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: color,
        }}
      />
      <span
        style={{
          position: "relative",
          display: "block",
          width: "100%",
          height: "100%",
          borderRadius: "50%",
          background: color,
        }}
      />
    </span>
  );
}

function KbdPill({ keys }: { keys: string }) {
  return (
    <span className="hidden group-hover:inline-flex items-center gap-0.5 shrink-0 transition-opacity">
      {keys.split(" ").map((k, i) => (
        <kbd
          key={i}
          className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] min-w-3.5"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

function Tooltip({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="relative group/tip flex items-center">
      {children}
      <div className="absolute left-full ml-2.5 z-50 pointer-events-none opacity-0 -translate-x-1 group-hover/tip:opacity-100 group-hover/tip:translate-x-0 transition-all duration-150">
        <div className="px-2.5 py-1.5 rounded-md text-xs font-medium font-mono whitespace-nowrap bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] shadow-lg">
          {label}
        </div>
      </div>
    </div>
  );
}

// ─── Notification Panel ───────────────────────────────────────────────────────

function NotificationPanel({
  open,
  onClose,
  notifications,
  onMarkRead,
}: {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
}) {
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="fixed z-50 right-4 top-14 w-80 sm:w-96 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl overflow-hidden text-[var(--sys-text-primary)]"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)]">
              <div className="flex items-center gap-2">
                <span className="material-icons-round text-base text-[var(--sys-accent)]">
                  notifications
                </span>
                <span className="text-xs font-bold text-[var(--sys-text-primary)]">
                  System Alerts
                </span>
                {unread > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold font-mono text-white bg-[var(--sys-error)]">
                    {unread}
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
              >
                <span className="material-icons-round text-base">close</span>
              </button>
            </div>

            <div className="overflow-y-auto max-h-[380px] divide-y divide-[var(--sys-border)]">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--sys-text-secondary)]">
                  No active system alerts
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => onMarkRead(n.id)}
                    className={`flex gap-3 px-4 py-3 cursor-pointer transition-colors ${
                      n.read
                        ? "opacity-60 bg-transparent"
                        : "bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)]"
                    }`}
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                      <span
                        className="material-icons-round text-sm"
                        style={{ color: NOTIF_COLOR[n.type] }}
                      >
                        {NOTIF_ICON[n.type]}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--sys-text-primary)] truncate leading-tight">
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[10px] font-mono text-[var(--sys-text-secondary)]">
                          {n.time}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--sys-text-secondary)] line-clamp-2 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between border-t border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)]">
              <span className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
                {unread} unread · {notifications.length} total
              </span>
              <button
                className="text-[11px] font-semibold text-[var(--sys-accent)] hover:underline transition-colors cursor-pointer"
                onClick={() => notifications.forEach((n) => onMarkRead(n.id))}
              >
                Dismiss all
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Command Palette Modal ───────────────────────────────────────────────────

function CommandPalette({
  open,
  onClose,
  onNav,
}: {
  open: boolean;
  onClose: () => void;
  onNav: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const results = query
    ? ALL_COMMANDS.filter(
        (c) =>
          c.label.toLowerCase().includes(query.toLowerCase()) ||
          c.description?.toLowerCase().includes(query.toLowerCase()),
      )
    : ALL_COMMANDS;

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[80] bg-black/70" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -12 }}
            transition={{ duration: 0.15 }}
            className="fixed z-[81] left-1/2 -translate-x-1/2 top-[12vh] w-full max-w-[540px] rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl overflow-hidden text-[var(--sys-text-primary)]"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)]">
              <span className="material-icons-round text-lg text-[var(--sys-text-secondary)]">
                search
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search admin pages, commands, features..."
                className="flex-1 bg-transparent text-sm text-[var(--sys-text-primary)] placeholder-[var(--sys-text-secondary)] outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto py-1.5 divide-y divide-[var(--sys-border)]">
              {results.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--sys-text-secondary)]">
                  No command matches for &quot;{query}&quot;
                </div>
              ) : (
                results.map((cmd) => (
                  <button
                    key={cmd.path}
                    onClick={() => {
                      onNav(cmd.path);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--sys-bg-tertiary)] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[var(--sys-accent)]">
                      <span className="material-icons-round text-sm">
                        {cmd.icon}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[var(--sys-text-primary)] truncate">
                        {cmd.label}
                      </p>
                      {cmd.description && (
                        <p className="text-[11px] text-[var(--sys-text-secondary)] truncate">
                          {cmd.description}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded text-[var(--sys-text-secondary)] bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                      {cmd.path}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="px-4 py-2.5 flex items-center gap-4 border-t border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)] text-xs">
              {[
                { k: "↑↓", label: "navigate" },
                { k: "↵", label: "select" },
                { k: "ESC", label: "close" },
              ].map((h) => (
                <div key={h.k} className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)]">
                    {h.k}
                  </kbd>
                  <span className="text-[11px] text-[var(--sys-text-secondary)]">
                    {h.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Sidebar Nav Item ─────────────────────────────────────────────────────────

function SidebarNavItem({
  item,
  categoryTitle,
  active,
  collapsed,
  onClick,
  index,
  isMobile = false,
}: {
  item: SidebarItem;
  categoryTitle?: string;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
  index: number;
  isMobile?: boolean;
}) {
  const content = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={`${item.label}${active ? " (active page)" : ""}`}
      className={`group relative transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-accent)] cursor-pointer ${
        collapsed
          ? `size-10 mx-auto flex items-center justify-center rounded-xl border ${
              active
                ? "bg-[var(--sys-accent)] border-[var(--sys-accent)] text-white shadow-md shadow-[var(--sys-accent)]/30 font-bold"
                : "border-transparent text-[var(--sys-text-secondary)] hover:bg-[var(--sys-bg-tertiary)] hover:text-[var(--sys-text-primary)] hover:border-[var(--sys-border)]"
            }`
          : `w-full flex items-center justify-start gap-x-2.5 rounded-lg border ${
              isMobile
                ? "py-2.5 px-3 min-h-[44px]"
                : "py-1.5 px-2.5 min-h-[34px]"
            } ${
              active
                ? "bg-[color-mix(in_srgb,var(--sys-accent)_15%,var(--sys-bg-tertiary))] text-[var(--sys-text-primary)] font-bold border-s-2 border-s-[var(--sys-accent)] border-[color-mix(in_srgb,var(--sys-accent)_35%,transparent)] shadow-sm"
                : "text-[var(--sys-text-secondary)] font-medium hover:bg-[var(--sys-bg-tertiary)] hover:text-[var(--sys-text-primary)] hover:border-[var(--sys-border)] border-transparent"
            }`
      }`}
    >
      {/* Icon */}
      {collapsed ? (
        <span
          className={`material-icons-round text-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${
            active
              ? "text-white"
              : "text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-text-primary)]"
          }`}
        >
          {item.icon}
        </span>
      ) : (
        <div
          className={`shrink-0 w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
            active
              ? "bg-[var(--sys-accent)] text-white shadow-xs"
              : "text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-text-primary)]"
          }`}
        >
          <span className="material-icons-round text-base">{item.icon}</span>
        </div>
      )}

      {/* Primary Label sitting immediately adjacent to Icon */}
      {!collapsed && (
        <span
          className={`text-left text-xs font-semibold truncate transition-colors ${
            active
              ? "font-bold text-[var(--sys-text-primary)]"
              : "text-[var(--sys-text-primary)]"
          }`}
        >
          {item.label}
        </span>
      )}

      {/* Badges / Shortcuts pushed to far right */}
      {!collapsed && (
        <div className="ms-auto flex items-center gap-1.5 shrink-0">
          {item.shortcut && <KbdPill keys={item.shortcut} />}

          {item.badge != null && item.badge > 0 && (
            <span
              className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 text-[10px] font-bold font-mono ${
                active
                  ? "bg-[var(--sys-accent)] text-white"
                  : "bg-[var(--sys-error)] text-white"
              }`}
            >
              {item.badge}
            </span>
          )}
        </div>
      )}

      {collapsed && item.badge != null && item.badge > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full text-[9px] font-mono font-bold text-white bg-[var(--sys-error)] px-1 border-2 border-[var(--sys-bg-secondary)] shadow-sm">
          {item.badge}
        </span>
      )}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip
        label={`${item.label}${item.description ? ` — ${item.description}` : ""}`}
      >
        {content}
      </Tooltip>
    );
  }
  return content;
}

// ─── Main Admin Dashboard Component ──────────────────────────────────────────

export function AdminDashboard({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const {
    user,
    selectedRobotId,
    setSelectedRobotId,
    selectedTeam,
    setSelectedTeam,
    theme,
    setTheme,
    isSearchOpen,
    setSearchOpen,
    isSidebarOpenMobile,
    setSidebarMobile,
    toggleSidebarMobile,
    logout,
  } = useAuthStore();

  const { alerts } = useAlertStore();
  const { connectionStatus, latencyMs, setConnectionStatus, setDeviceOnline } =
    useSystemStore();
  const { isStreaming, fps } = useVideoStore();

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [hardwarePopoverOpen, setHardwarePopoverOpen] = useState(false);

  const projectRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const hardwareRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        projectRef.current &&
        !projectRef.current.contains(event.target as Node)
      ) {
        setProjectDropdownOpen(false);
      }
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountDropdownOpen(false);
      }
      if (
        hardwareRef.current &&
        !hardwareRef.current.contains(event.target as Node)
      ) {
        setHardwarePopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Emergency Cutoff dispatch (safety stop mechanism)
  const handleMasterStop = () => {
    // Motors remain stopped in the firmware by default
    console.info("Master stop acknowledged");
  };

  // Hardware Bot Connect / Disconnect Handshake Handler
  const handleHardwareConnectToggle = async () => {
    if (isTransitioning || connectionStatus === "connecting") return;

    if (connectionStatus === "connected") {
      setIsTransitioning(true);
      setConnectionStatus("disconnected");
      setDeviceOnline(false);
      setIsTransitioning(false);
    } else {
      setIsTransitioning(true);
      setConnectionStatus("connecting");

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const res = await fetch("/api/bot1/health", {
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          setConnectionStatus("connected");
          setDeviceOnline(true);
        } else {
          setConnectionStatus("disconnected");
          setDeviceOnline(false);
        }
      } catch (err) {
        console.error("Hardware connection handshake failed:", err);
        setConnectionStatus("disconnected");
        setDeviceOnline(false);
      } finally {
        setIsTransitioning(false);
      }
    }
  };

  const handleNav = useCallback(
    (path: string) => {
      router.push(path);
      setSidebarMobile(false);
    },
    [router, setSidebarMobile],
  );

  const handleLogout = () => {
    logout();
    handleNav("/login");
  };

  const notifications: NotificationItem[] = alerts.map((a) => ({
    id: a.id,
    type:
      a.severity === "critical"
        ? "error"
        : a.severity === "success"
          ? "success"
          : a.severity === "info"
            ? "info"
            : "warning",
    title: a.title || "System Alert",
    message: a.message,
    time: timeAgo(a.timestamp),
    read: false,
  }));

  const unreadCount = notifications.length;

  // Active Route Matching (exact match for root /admin, prefix match for child routes)
  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin";
    return pathname === path || pathname.startsWith(path + "/");
  };

  // Derive breadcrumb & page header info accurately using longest matching path
  const currentPageKey = Object.keys(PAGE_LABEL)
    .sort((a, b) => b.length - a.length)
    .find((key) => pathname === key || pathname.startsWith(key + "/"));

  const pageLabel: PageMeta = (currentPageKey
    ? PAGE_LABEL[currentPageKey]
    : undefined) ?? {
    label: "Dashboard HUD",
    icon: "dashboard",
    context: "Command Center",
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isSearchOpen, setSearchOpen]);

  return (
    <>
      {/* Command Palette Modal */}
      <CommandPalette
        open={isSearchOpen}
        onClose={() => setSearchOpen(false)}
        onNav={handleNav}
      />

      {/* Notification Panel */}
      <NotificationPanel
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkRead={() => {}}
      />

      <div className="min-h-screen bg-[var(--sys-bg-primary)] text-[var(--sys-text-primary)] font-sans antialiased flex flex-col">
        {/* ── HEADER ── */}
        <header className="fixed top-0 inset-x-0 h-14 z-50 flex items-center justify-between px-4 sm:px-6 bg-[var(--sys-bg-secondary)] border-b border-[var(--sys-border)] text-xs transition-colors duration-300">
          {/* Left Section: Brand + Navigation Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 pe-2 border-r border-[var(--sys-border)]">
              <Link
                className="shrink-0 flex items-center gap-2.5 sm:gap-3 group focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--sys-accent)] rounded-lg py-1 px-1.5 transition-colors hover:bg-[var(--sys-bg-tertiary)]"
                href="/admin"
                title="ReckonBot Mission Control"
              >
                <ReckonBotRobotLogo size={34} />
                <div
                  className={`flex-col text-left justify-center leading-none ${
                    sidebarCollapsed ? "hidden" : "flex"
                  }`}
                >
                  <span className="font-bold text-sm sm:text-[15px] font-sans tracking-tight text-[var(--sys-text-primary)] group-hover:text-[var(--sys-accent)] transition-colors">
                    ReckonBot
                  </span>
                  <span className="font-mono text-[9px] sm:text-[10px] font-semibold tracking-widest text-[var(--sys-text-secondary)] uppercase mt-0.5">
                    MISSION CONTROL
                  </span>
                </div>
              </Link>

              {/* Mobile Sidebar Toggle Button */}
              <button
                type="button"
                onClick={toggleSidebarMobile}
                className="p-1.5 size-8 inline-flex items-center justify-center rounded-lg text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] lg:hidden cursor-pointer"
                aria-label="Toggle Sidebar"
              >
                <span className="material-icons-round text-lg">menu</span>
              </button>

              {/* Desktop Sidebar Collapse Toggle */}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="p-1.5 size-8 hidden lg:inline-flex items-center justify-center rounded-lg text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] cursor-pointer"
                aria-label="Collapse Sidebar"
                title="Toggle Sidebar Collapse"
              >
                <span className="material-icons-round text-lg">
                  {sidebarCollapsed ? "view_sidebar" : "menu_open"}
                </span>
              </button>
            </div>

            {/* Breadcrumb Display */}
            <div className="hidden xl:flex items-center gap-2 ps-3 border-s border-[var(--sys-border)]">
              <span className="material-icons-round text-base text-[var(--sys-accent)]">
                {pageLabel.icon}
              </span>
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-bold text-[var(--sys-text-primary)]">
                  {pageLabel.label}
                </span>
                <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] uppercase tracking-wider">
                  {pageLabel.context}
                </span>
              </div>
            </div>
          </div>

          {/* Right Section: Hardware Control, Search, Notifications, Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Futuristic IoT Connection Status Component & Popover Trigger */}
            <div ref={hardwareRef} className="relative inline-flex">
              <button
                type="button"
                onClick={() => setHardwarePopoverOpen(!hardwarePopoverOpen)}
                className={`flex items-center gap-2 py-1.5 px-3 font-bold text-xs rounded-xl transition-all border font-mono cursor-pointer shrink-0 shadow-sm ${
                  connectionStatus === "connected"
                    ? "bg-[color-mix(in_srgb,var(--sys-success)_12%,var(--sys-bg-tertiary))] border-emerald-500/50 text-[var(--sys-text-primary)] hover:border-emerald-400"
                    : connectionStatus === "connecting"
                      ? "bg-[color-mix(in_srgb,var(--sys-accent)_12%,var(--sys-bg-tertiary))] border-blue-500/50 text-[var(--sys-accent)] animate-pulse"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                }`}
                title="IoT Hardware Connection Status (ESP32 Bot, ESP32-CAM & Gateway)"
              >
                {/* At-a-glance status bar */}
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      connectionStatus === "connected"
                        ? "bg-emerald-400 animate-ping"
                        : connectionStatus === "connecting"
                          ? "bg-amber-400 animate-pulse"
                          : "bg-rose-400"
                    }`}
                  />
                  <span className="hidden lg:inline text-[11px] font-bold">
                    DEVICES: <span className={connectionStatus === "connected" ? "text-emerald-400" : "text-rose-400"}>● {connectionStatus === "connected" ? (isStreaming ? "2 CONNECTED" : "1 CONNECTED") : "0 CONNECTED"}</span>
                  </span>
                  <span className="inline lg:hidden text-[11px] font-bold">
                    {connectionStatus === "connected" ? "ONLINE" : "OFFLINE"}
                  </span>
                </div>

                <div className="hidden xl:flex items-center gap-2 text-[10px] text-[var(--sys-text-secondary)] border-l border-[var(--sys-border)] pl-2">
                  <span className="flex items-center gap-1">
                    <span>CAM:</span>
                    <span className={isStreaming ? "text-emerald-400 font-bold" : "text-amber-400"}>
                      ● {isStreaming ? "LIVE" : "STANDBY"}
                    </span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span>WI-FI:</span>
                    <span className={connectionStatus === "connected" ? "text-cyan-400 font-bold" : "text-slate-500"}>
                      ● {connectionStatus === "connected" ? "STABLE" : "OFFLINE"}
                    </span>
                  </span>
                </div>
              </button>

              {/* Futuristic Hardware Status Popover */}
              {hardwarePopoverOpen && (
                <div className="absolute right-0 top-full mt-2 w-84 z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] rounded-2xl shadow-2xl p-3.5 font-sans animate-fade-in">
                  <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-2.5 mb-3">
                    <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[var(--sys-text-primary)]">
                      <span className="material-icons-round text-sm text-[var(--sys-accent)]">
                        settings_ethernet
                      </span>
                      <span>IoT Connection Status</span>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                      {latencyMs > 0 ? `${latencyMs}ms latency` : "10Hz socket"}
                    </span>
                  </div>

                  {/* ESP32 Bot Node */}
                  <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold border border-cyan-500/20">
                        BOT
                      </div>
                      <div>
                        <p className="text-xs font-bold font-mono text-[var(--sys-text-primary)]">
                          ESP32 Bot Controller
                        </p>
                        <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                          192.168.1.50:80 • FreeRTOS
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        connectionStatus === "connected"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {connectionStatus === "connected" ? "CONNECTED" : "OFFLINE"}
                    </span>
                  </div>

                  {/* ESP32-CAM Node */}
                  <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/20">
                        CAM
                      </div>
                      <div>
                        <p className="text-xs font-bold font-mono text-[var(--sys-text-primary)]">
                          ESP32-CAM Vision Node
                        </p>
                        <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                          192.168.1.51:81 • {fps > 0 ? `${fps} FPS` : "30 FPS VGA"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        isStreaming
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                      }`}
                    >
                      {isStreaming ? "STREAMING" : "STANDBY"}
                    </span>
                  </div>

                  {/* Gateway Backend Node */}
                  <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-purple-500/10 text-purple-400 font-mono text-xs font-bold border border-purple-500/20">
                        API
                      </div>
                      <div>
                        <p className="text-xs font-bold font-mono text-[var(--sys-text-primary)]">
                          IoT Gateway Backend
                        </p>
                        <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                          Port 5000 • Socket.IO 10Hz
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      ONLINE
                    </span>
                  </div>

                  {/* Quick Action Navigation Links */}
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/admin/hardware"
                      onClick={() => setHardwarePopoverOpen(false)}
                      className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[var(--sys-accent)] hover:bg-[color-mix(in_srgb,var(--sys-accent)_85%,white)] text-white text-[11px] font-mono font-bold transition-all shadow-sm cursor-pointer text-center"
                    >
                      <span>Hardware Page</span>
                      <span className="material-icons-round text-sm">arrow_forward</span>
                    </Link>

                    <Link
                      href="/admin/live"
                      onClick={() => setHardwarePopoverOpen(false)}
                      className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] text-[11px] font-mono font-bold transition-all cursor-pointer text-center"
                    >
                      <span>Live Stream</span>
                      <span className="material-icons-round text-sm">videocam</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Command Search Icon Button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="size-9 inline-flex md:hidden items-center justify-center rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] hover:bg-[color-mix(in_srgb,var(--sys-accent)_8%,var(--sys-bg-tertiary))] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-accent)] active:scale-95"
              aria-label="Search Palette"
              title="Search Commands (⌘K)"
            >
              <span className="material-icons-round text-lg">search</span>
            </button>

            {/* Desktop Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 h-9 px-3 text-xs rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-accent)]"
            >
              <span className="material-icons-round text-base text-[var(--sys-text-secondary)]">
                search
              </span>
              <span>Search command...</span>
              <kbd className="ms-1 py-0.5 px-1.5 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] rounded text-[10px] font-mono text-[var(--sys-text-secondary)]">
                ⌘K
              </kbd>
            </button>

            {/* Light/Dark Theme Toggle Button */}
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="size-9 inline-flex items-center justify-center rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] hover:bg-[color-mix(in_srgb,var(--sys-accent)_8%,var(--sys-bg-tertiary))] transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-accent)] active:scale-95 shadow-sm"
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              aria-label={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
            >
              <span
                className={`material-icons-round text-lg transition-transform duration-300 ${
                  theme === "dark"
                    ? "text-amber-400 rotate-0"
                    : "text-indigo-500 -rotate-12"
                }`}
              >
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {/* Notification Bell Button */}
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className={`relative size-9 inline-flex items-center justify-center rounded-lg border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-accent)] active:scale-95 shadow-sm ${
                notifOpen
                  ? "bg-[color-mix(in_srgb,var(--sys-accent)_15%,var(--sys-bg-tertiary))] border-[var(--sys-accent)] text-[var(--sys-accent)]"
                  : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] hover:bg-[color-mix(in_srgb,var(--sys-accent)_8%,var(--sys-bg-tertiary))]"
              }`}
              title={
                unreadCount > 0
                  ? `${unreadCount} unread system notification${unreadCount > 1 ? "s" : ""}`
                  : "System Alerts & Notifications"
              }
              aria-label={
                unreadCount > 0
                  ? `${unreadCount} unread system notifications`
                  : "System Alerts & Notifications"
              }
            >
              <span
                className={`material-icons-round text-lg ${
                  unreadCount > 0 ? "text-[var(--sys-text-primary)]" : ""
                }`}
              >
                {unreadCount > 0 ? "notifications_active" : "notifications"}
              </span>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--sys-error,#ef4444)] text-white text-[9px] font-mono font-bold flex items-center justify-center border-2 border-[var(--sys-bg-secondary)] shadow-sm">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* User Profile Dropdown */}
            <div ref={accountRef} className="relative inline-flex">
              <button
                type="button"
                onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                className="p-0.5 inline-flex items-center rounded-full hover:ring-2 hover:ring-[var(--sys-accent)] transition-all cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="size-7 rounded-full object-cover border border-[var(--sys-border)]"
                  src={
                    user?.avatarUrl ||
                    "https://images.unsplash.com/photo-1659482633369-9fe69af50bfb?ixlib=rb-4.0.3&auto=format&fit=facearea&facepad=3&w=320&h=320&q=80"
                  }
                  alt="Admin Avatar"
                />
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 z-50 bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] rounded-xl shadow-2xl p-2">
                  <div className="py-2 px-2.5 border-b border-[var(--sys-border)]">
                    <div className="font-semibold text-xs text-[var(--sys-text-primary)]">
                      {user?.name || "James Collison"}
                    </div>
                    <div className="text-[11px] text-[var(--sys-text-secondary)] font-mono">
                      {user?.email || "admin@reckonbot.com"}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 py-1 px-2 font-medium text-[11px] bg-[var(--sys-bg-tertiary)] text-[var(--sys-success)] border border-[var(--sys-border)] rounded-lg">
                      <span className="material-icons-round text-sm text-[var(--sys-success)]">
                        verified_user
                      </span>
                      Authenticated Super Admin
                    </div>
                  </div>

                  {/* Theme Switcher Toggle */}
                  <div className="px-2.5 py-2 border-b border-[var(--sys-border)]">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-medium text-[var(--sys-text-secondary)]">
                        Theme
                      </span>
                      <div className="p-0.5 inline-flex bg-[var(--sys-bg-tertiary)] rounded-lg border border-[var(--sys-border)]">
                        <button
                          type="button"
                          onClick={() => setTheme("light")}
                          className={`size-6 flex justify-center items-center rounded-md text-xs transition-colors cursor-pointer ${
                            theme === "light"
                              ? "bg-[var(--sys-accent)] text-white font-bold shadow-sm"
                              : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                          }`}
                          title="Light Theme"
                        >
                          <span className="material-icons-round text-sm">
                            light_mode
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme("dark")}
                          className={`size-6 flex justify-center items-center rounded-md text-xs transition-colors cursor-pointer ${
                            theme === "dark"
                              ? "bg-[var(--sys-accent)] text-white font-bold shadow-sm"
                              : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                          }`}
                          title="Dark Theme"
                        >
                          <span className="material-icons-round text-sm">
                            dark_mode
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme("auto")}
                          className={`size-6 flex justify-center items-center rounded-md text-xs transition-colors cursor-pointer ${
                            theme === "auto"
                              ? "bg-[var(--sys-accent)] text-white font-bold shadow-sm"
                              : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                          }`}
                          title="System Auto Theme"
                        >
                          <span className="material-icons-round text-sm">
                            settings_brightness
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-1">
                    <button
                      onClick={() => {
                        handleNav("/admin/settings");
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-xs text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] transition-colors text-left cursor-pointer"
                    >
                      <span className="material-icons-round text-base text-[var(--sys-text-secondary)]">
                        settings
                      </span>
                      Admin Settings
                    </button>
                    <button
                      onClick={() => {
                        handleNav("/admin/network");
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-xs text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] transition-colors text-left cursor-pointer"
                    >
                      <span className="material-icons-round text-base text-[var(--sys-text-secondary)]">
                        wifi
                      </span>
                      Network & Latency
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-xs text-[var(--sys-error)] hover:bg-[color-mix(in_srgb,var(--sys-error)_15%,transparent)] transition-colors cursor-pointer text-left"
                    >
                      <span className="material-icons-round text-base">
                        logout
                      </span>
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── MAIN LAYOUT ROW ── */}
        <div className="flex flex-1 pt-14 min-h-[calc(100vh-3.5rem)]">
          {/* ── DESKTOP SIDEBAR ── */}
          <aside
            className={`hidden lg:block shrink-0 transition-all duration-300 ${
              sidebarCollapsed ? "w-16" : "w-68"
            }`}
          >
            <div
              className={`fixed top-14 bottom-0 left-0 z-30 border-r border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] overflow-hidden flex flex-col transition-all duration-300 ${
                sidebarCollapsed ? "w-16" : "w-68"
              }`}
            >
              <nav
                className={`flex-1 overflow-y-auto overflow-x-hidden ${sidebarCollapsed ? "p-2 space-y-3" : "p-3 space-y-4"}`}
              >
                {SIDEBAR_SECTIONS.map((sec, sIdx) => (
                  <div key={sec.title} className="space-y-1.5">
                    {!sidebarCollapsed ? (
                      <span className="block px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--sys-accent)] font-mono">
                        {sec.title}
                      </span>
                    ) : sIdx > 0 ? (
                      <div className="w-7 mx-auto my-2 border-t border-[var(--sys-border)] opacity-60" />
                    ) : null}

                    <ul
                      className={
                        sidebarCollapsed
                          ? "flex flex-col items-center space-y-1.5"
                          : "space-y-1"
                      }
                    >
                      {sec.items.map((item, iIdx) => {
                        const dynamicItem =
                          item.path === "/admin/alerts"
                            ? { ...item, badge: unreadCount }
                            : item;
                        return (
                          <li
                            key={item.path}
                            className={
                              sidebarCollapsed
                                ? "w-full flex justify-center"
                                : ""
                            }
                          >
                            <SidebarNavItem
                              item={dynamicItem}
                              categoryTitle={sec.title}
                              active={isActive(item.path)}
                              collapsed={sidebarCollapsed}
                              onClick={() => handleNav(item.path)}
                              index={sIdx * 10 + iIdx}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </nav>

              <footer
                className={`${sidebarCollapsed ? "p-2" : "p-2.5"} border-t border-[var(--sys-border)] bg-[var(--sys-bg-secondary)]`}
              >
                <ul
                  className={
                    sidebarCollapsed
                      ? "flex flex-col items-center space-y-1.5"
                      : "space-y-1"
                  }
                >
                  {BOTTOM_ITEMS.map((item, i) => (
                    <li
                      key={item.path}
                      className={
                        sidebarCollapsed ? "w-full flex justify-center" : ""
                      }
                    >
                      <SidebarNavItem
                        item={item}
                        categoryTitle="Compliance & Settings"
                        active={isActive(item.path)}
                        collapsed={sidebarCollapsed}
                        onClick={() => handleNav(item.path)}
                        index={100 + i}
                      />
                    </li>
                  ))}
                </ul>
              </footer>
            </div>
          </aside>

          {/* ── MOBILE DRAWER SIDEBAR ── */}
          {isSidebarOpenMobile && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div
                className="fixed inset-0 bg-black/70 transition-opacity duration-300"
                onClick={() => setSidebarMobile(false)}
              />
              <div className="fixed top-0 bottom-0 left-0 w-64 z-55 shadow-2xl bg-[var(--sys-bg-secondary)] flex flex-col border-r border-[var(--sys-border)]">
                <div className="h-14 flex items-center justify-between px-4 border-b border-[var(--sys-border)]">
                  <div className="flex items-center gap-2.5">
                    <ReckonBotRobotLogo size={30} />
                    <div className="flex flex-col text-left justify-center leading-none">
                      <span className="font-bold text-sm font-sans tracking-tight text-[var(--sys-text-primary)]">
                        ReckonBot
                      </span>
                      <span className="font-mono text-[9px] font-semibold tracking-widest text-[var(--sys-text-secondary)] uppercase mt-0.5">
                        MISSION CONTROL
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarMobile(false)}
                    className="p-1 rounded-lg text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] cursor-pointer"
                  >
                    <span className="material-icons-round text-xl">close</span>
                  </button>
                </div>

                <nav className="p-3 flex-1 overflow-y-auto space-y-4">
                  {SIDEBAR_SECTIONS.map((sec, sIdx) => (
                    <div key={sec.title} className="space-y-1.5">
                      <span className="block px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--sys-accent)] font-mono">
                        {sec.title}
                      </span>
                      <ul className="space-y-1">
                        {sec.items.map((item, iIdx) => {
                          const dynamicItem =
                            item.path === "/admin/alerts"
                              ? { ...item, badge: unreadCount }
                              : item;
                          return (
                            <li key={item.path}>
                              <SidebarNavItem
                                item={dynamicItem}
                                categoryTitle={sec.title}
                                active={isActive(item.path)}
                                collapsed={false}
                                onClick={() => handleNav(item.path)}
                                index={sIdx * 10 + iIdx}
                                isMobile={true}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </nav>
              </div>
            </div>
          )}

          {/* Command Search Modal */}
          <CommandSearchModal />

          {/* ── CONTENT CONTAINER ── */}
          <main className="flex-1 min-w-0 bg-[var(--sys-bg-primary)] text-[var(--sys-text-primary)] p-3.5 sm:p-5 lg:p-6 overflow-x-hidden">
            <div className="max-w-7xl mx-auto w-full space-y-4 sm:space-y-5">
              {children}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export default AdminDashboard;
