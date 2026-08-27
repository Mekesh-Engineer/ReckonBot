# 03. Supervisor Pages Specification

## 1. Executive Summary

This document specifies the technical design, UI/UX layout, components, and data querying pipelines for the supervisor-facing audit and reporting interfaces of the **ReckonBot V2X** web command application:
- **Audit & Reports Console (`/supervisor`)**

---

## 2. Audit & Reports Console (`/supervisor`)

### 2.1 Purpose & Role Gating
Accessible to roles with `Supervisor`, `Admin`, or `Superadmin` privileges. Enables safety officers and supervisors to review historical vehicle telemetry records, analyze automated safety incident logs (such as geofence quiet zone violations, ultrasonic auto-braking events, and AI collision overrides), and asynchronously generate PDF/CSV audit compliance reports.

### 2.2 UI Component Layout
```text
SupervisorConsolePage (app/supervisor/page.tsx)
├── HeaderFilterToolbar
│   ├── DateRangePicker (Last Hour, Last 24 Hours, Custom Range)
│   ├── BotSelectorDropdown (Select target robot instance or fleet aggregate)
│   ├── IncidentSeverityFilter (All, Info, Warning, Critical Auto-Brake)
│   └── ExportReportDropdown
│       ├── ExportPDFButton (Dispatches BullMQ report generator worker)
│       └── ExportCSVButton (Streams raw telemetry dataset)
│
├── ContentTabsContainer
│   ├── Tab 1: Safety Incident Audit Timeline (Default View)
│   │   ├── IncidentSummaryCards (Total Violations, Auto-Brake Triggers, Blocked Horn Attempts)
│   │   └── IncidentAuditTable (components/tables/IncidentAuditTable.tsx)
│   │       ├── Columns: Timestamp, Event Type, Latitude/Longitude, Speed, Trigger Source, Snapshot
│   │       └── RowAction: View Snapshot / Replay Incident Telemetry
│   │
│   ├── Tab 2: High-Density Telemetry Log Viewer
│   │   ├── SearchAndFilterBar
│   │   └── TelemetryLogTable (components/tables/TelemetryLogTable.tsx)
│   │       ├── Columns: Time, Lat, Lon, Left PWM, Right PWM, Ultrasonic (cm), IR Sensors, Temp, Batt (V)
│   │       └── PaginationControls (50 / 100 / 250 rows per page)
│   │
│   └── Tab 3: Historical Trend Analytics
│       ├── MultiSeriesTelemetryChart (Speed vs. Ultrasonic Distance vs. Zone Proximity)
│       └── BatteryDischargeChart (Voltage degradation over operating time)
│
└── ReportDownloadNotificationModal (Rendered when background BullMQ worker finishes report generation)
```
