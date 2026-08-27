# User-Facing Pages Specification & Navigation Hierarchy

## 1. Executive Summary

This document specifies the complete page architecture, routing table, role-based access control (RBAC) gates, and user navigation hierarchy for the **ReckonBot V2X (GeoPace Edition)** web command application.

The web application is built on **Next.js 15 App Router** with **React 19**, **TypeScript**, and **Tailwind CSS 4**, delivering distinct interfaces tailored to 5 user tiers:
1. **Public Users**: Unauthenticated visitors exploring product architecture, hardware specifications, and interactive telemetry demos.
2. **Operators**: Authenticated rover pilots conducting real-time teleoperation, live camera monitoring with AI bounding boxes, virtual D-Pad control, and manual safety overrides.
3. **Supervisors**: Safety officers and analysts reviewing historical sensor telemetry logs, incident audit timelines, and generating compliance reports (PDF/CSV).
4. **Admins**: Fleet managers configuring geofence perimeter coordinates, speed limits, buzzer behaviors, and sensor trigger thresholds.
5. **Superadmins**: System administrators managing multi-tenant robot instances, monitoring raw system diagnostics, and triggering Over-The-Air (OTA) firmware deployments.

---

## 2. Master Route & Role Access Matrix

| Route Path | Page Name | Minimum Role | Primary Subsystems / Components |
| :--- | :--- | :--- | :--- |
| `/` | **Public Showcase** | `Public (Unauthenticated)` | Hero Section, Architecture Diagram, Interactive Demo Widgets, Specifications |
| `/auth/login` | **Operator Login** | `Public` | Email/Password Form, Firebase Auth, MFA Challenge, Role Redirector |
| `/auth/reset` | **Password Recovery** | `Public` | Email Verification Form, Firebase Password Reset Dispatcher |
| `/dashboard` | **Live Telemetry HUD** | `Operator` | Status Banner, Dual Motor Radial Gauges, Geofence Proximity Meter, Sensor Grid |
| `/operator` | **Teleoperation Cockpit** | `Operator` | Live MJPEG Video + AI Bounding Boxes, 8-way Virtual D-Pad, E-Stop Button, Horn Trigger |
| `/supervisor` | **Audit & Reports Console** | `Supervisor` | High-Density Telemetry Table, Safety Incident Audit Timeline, BullMQ PDF Exporter |
| `/admin` | **Geofence & Config Studio** | `Admin` | Interactive Leaflet Map Zone Editor, Speed Calibrator, Ultrasonic/AI Threshold Sliders |
| `/superadmin` | **Fleet & Utility Center** | `Superadmin` | Multi-Robot Fleet Grid, Node Health Diagnostics, Raw Socket Log Stream, OTA Manager |

---

## 3. Navigation Hierarchy & Component Layout

```text
RootLayout (app/layout.tsx)
│
├── Providers (Theme, QueryClient, Auth, Socket.IO, Toast)
│
├── HeaderBar (Connection Status, Bot Selector, Current Geofence Badge, User Menu)
│
├── SidebarNav (Collapsible Navigation Bar)
│   ├── [Public / Guest View]
│   │   ├── 🏠 Home (/)
│   │   └── 🔐 Login (/auth/login)
│   │
│   ├── [Operator View]
│   │   ├── 📊 Dashboard (/dashboard)
│   │   └── 🎮 Teleoperation Cockpit (/operator)
│   │
│   ├── [Supervisor View]
│   │   ├── 📊 Dashboard (/dashboard)
│   │   ├── 🎮 Teleoperation Cockpit (/operator)
│   │   └── 📋 Audit & Reports (/supervisor)
│   │
│   ├── [Admin View]
│   │   ├── 📊 Dashboard (/dashboard)
│   │   ├── 🎮 Teleoperation Cockpit (/operator)
│   │   ├── 📋 Audit & Reports (/supervisor)
│   │   └── ⚙️ Geofence & Settings (/admin)
│   │
│   └── [Superadmin View]
│       ├── 📊 Dashboard (/dashboard)
│       ├── 🎮 Teleoperation Cockpit (/operator)
│       ├── 📋 Audit & Reports (/supervisor)
│       ├── ⚙️ Geofence & Settings (/admin)
│       └── 🛠️ Fleet Utilities (/superadmin)
│
├── Main Page Content (app/<route>/page.tsx)
│
└── Footer (System Status, Firmware Version, Geodesic Datum, Latency Benchmark)
```

---

## 4. Page Specifications Index

Detailed specifications for each page category are documented in the sub-specifications:
1. **[01_Public_Pages_Spec.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/01_Public_Pages_Spec.md)**: Landing page, system specifications, and interactive product demo.
2. **[02_Operator_Pages_Spec.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/02_Operator_Pages_Spec.md)**: Live operator HUD, dual motor gauges, teleoperation cockpit, virtual D-Pad, and live AI vision.
3. **[03_Supervisor_Pages_Spec.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/03_Supervisor_Pages_Spec.md)**: Historical telemetry table, safety incident timeline, and asynchronous report generator.
4. **[04_Admin_Pages_Spec.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/04_Admin_Pages_Spec.md)**: Interactive geofence map perimeter editor, speed limit tuning, and sensor threshold calibration.
5. **[05_Superadmin_Utility_Pages_Spec.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/05_Superadmin_Utility_Pages_Spec.md)**: Multi-robot fleet fleet manager, node health diagnostics, and OTA firmware updater.
