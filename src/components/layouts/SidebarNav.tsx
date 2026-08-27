'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Gamepad2,
  ShieldCheck,
  Settings2,
  Globe,
  FileBarChart,
  Video,
  MapPinned,
  AlertTriangle,
  ServerCog,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  roles?: string[];
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Operations',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Teleop Cockpit', href: '/operator', icon: Gamepad2 },
      { label: 'Live Camera', href: '/operator/camera', icon: Video },
      { label: 'Geofence Map', href: '/operator/geofence', icon: MapPinned },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      { label: 'Safety Incidents', href: '/supervisor', icon: AlertTriangle, roles: ['supervisor', 'admin', 'superadmin'] },
      { label: 'Reports', href: '/supervisor/reports', icon: FileBarChart, roles: ['supervisor', 'admin', 'superadmin'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Zone Editor', href: '/admin', icon: Globe, roles: ['admin', 'superadmin'] },
      { label: 'Access Control', href: '/admin/access', icon: ShieldCheck, roles: ['admin', 'superadmin'] },
      { label: 'Fleet Manager', href: '/superadmin', icon: ServerCog, roles: ['superadmin'] },
      { label: 'System Config', href: '/superadmin/config', icon: Settings2, roles: ['superadmin'] },
    ],
  },
];

export function SidebarNav() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <aside
      className={`fixed left-0 top-16 bottom-0 flex flex-col transition-all duration-300 ease-in-out z-[300] ${
        collapsed ? 'w-[68px]' : 'w-[240px]'
      }`}
      style={{
        background: 'var(--sys-bg-secondary)',
        borderRight: '1px solid var(--sys-border)',
      }}
    >
      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {navSections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <h3
                className="text-[10px] font-semibold uppercase tracking-[0.12em] mb-2 px-3"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {section.title}
              </h3>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 group relative ${
                        collapsed ? 'justify-center' : ''
                      }`}
                      style={{
                        background: isActive ? 'var(--sys-bg-tertiary)' : 'transparent',
                        color: isActive ? 'var(--sys-accent)' : 'var(--sys-text-secondary)',
                        borderLeft: isActive ? '2px solid var(--sys-accent)' : '2px solid transparent',
                      }}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                        isActive ? '' : 'group-hover:text-[var(--sys-text-primary)]'
                      }`} />
                      {!collapsed && (
                        <span className={`text-sm font-medium transition-colors ${
                          isActive ? '' : 'group-hover:text-[var(--sys-text-primary)]'
                        }`}>
                          {item.label}
                        </span>
                      )}
                      {item.badge && !collapsed && (
                        <span
                          className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{
                            background: 'var(--sys-bg-tertiary)',
                            color: 'var(--sys-error)',
                            border: '1px solid var(--sys-border)',
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Collapse Toggle */}
      <div className="p-3 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl transition-colors hover:bg-white/5"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span className="text-xs font-medium">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
