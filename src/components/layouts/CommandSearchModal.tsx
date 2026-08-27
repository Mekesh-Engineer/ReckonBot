'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Gamepad2,
  Tv,
  Activity,
  MapPin,
  Shield,
  Radio,
  Camera,
  Eye,
  AlertTriangle,
  History,
  HardDrive,
  Sliders,
  FileSpreadsheet,
  Settings,
  Octagon,
  X,
  ArrowRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface SearchItem {
  title: string;
  category: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
}

const searchableRoutes: SearchItem[] = [
  { title: 'Dashboard HUD', category: 'Command Center', href: '/admin', icon: LayoutDashboard },
  { title: 'Vehicle Control Cockpit', category: 'Operations', href: '/admin/control', icon: Gamepad2, shortcut: 'C' },
  { title: 'Live Multiview', category: 'Operations', href: '/admin/live', icon: Tv },
  { title: 'Telemetry & Sensor Lab', category: 'Monitoring', href: '/admin/telemetry', icon: Activity },
  { title: 'GPS & Location Tracking', category: 'Monitoring', href: '/admin/location', icon: MapPin },
  { title: 'Geofence Zones & Speed Clamps', category: 'Monitoring', href: '/admin/geofence', icon: Shield },
  { title: 'Network & Latency Diagnostics', category: 'Monitoring', href: '/admin/network', icon: Radio },
  { title: 'Live Camera Vision (ESP32-CAM)', category: 'AI & Vision', href: '/admin/vision', icon: Camera },
  { title: 'AI Detection & Analytics (YOLOv8)', category: 'AI & Vision', href: '/admin/ai', icon: Eye },
  { title: 'Safety Alerts & Alarms', category: 'Safety & Audit', href: '/admin/alerts', icon: AlertTriangle },
  { title: 'System Events Timeline', category: 'Safety & Audit', href: '/admin/events', icon: History },
  { title: 'Hardware Connection (ESP32 / CAM)', category: 'System', href: '/admin/hardware', icon: HardDrive, shortcut: 'H' },
  { title: 'Devices & Fleet Diagnostics (OTA)', category: 'System', href: '/admin/devices', icon: HardDrive },
  { title: 'Safety Thresholds & Kinematics', category: 'System', href: '/admin/configuration', icon: Sliders },
  { title: 'Reports & Data Export (PDF/CSV)', category: 'Compliance', href: '/admin/reports', icon: FileSpreadsheet },
  { title: 'Admin Settings & Preferences', category: 'Settings', href: '/admin/settings', icon: Settings },
];

export function CommandSearchModal() {
  const router = useRouter();
  const { isSearchOpen, setSearchOpen } = useAuthStore();
  const [query, setQuery] = useState('');

  // Listen for global Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  if (!isSearchOpen) return null;

  const filtered = searchableRoutes.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    setSearchOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-[600] flex items-start justify-center pt-20 px-4 bg-black/75 animate-fade-in">
      <div
        className="w-full max-w-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-200 dark:border-neutral-800">
          <Search className="w-5 h-5 text-gray-400 dark:text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, telemetry, hardware, or controls..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-gray-800 dark:text-neutral-200 focus:outline-none placeholder:text-gray-400 dark:placeholder:text-neutral-500"
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-neutral-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-500 dark:text-neutral-400">
              No matching pages or tools found for &quot;{query}&quot;
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.href}
                  onClick={() => handleSelect(item.href)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs text-gray-800 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-neutral-200 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {item.title}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-neutral-400">
                        {item.category}
                      </div>
                    </div>
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-neutral-950 border-t border-gray-200 dark:border-neutral-800 text-[11px] text-gray-500 dark:text-neutral-400 font-mono">
          <span>Navigate with mouse or enter</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
