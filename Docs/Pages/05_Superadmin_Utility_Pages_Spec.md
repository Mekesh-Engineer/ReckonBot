# 05. Superadmin Utility Pages Specification

## 1. Executive Summary

This document specifies the technical design, UI/UX layout, components, and diagnostic tools for the superadministrator utility interfaces of the **ReckonBot V2X** web command application:
- **Fleet & Utility Center (`/superadmin`)**

---

## 2. Fleet & Utility Center (`/superadmin`)

### 2.1 Purpose & Role Gating
Restricted exclusively to `Superadmin` privileges. Provides enterprise multi-robot fleet management, hardware health diagnostics, raw WebSocket telemetry streaming, and Over-The-Air (OTA) firmware upgrade orchestration.

### 2.2 UI Component Layout
```text
SuperadminUtilityPage (app/superadmin/page.tsx)
├── SuperadminTabsContainer
│   │
│   ├── Tab 1: Multi-Robot Fleet Grid (Default View)
│   │   ├── FleetOverviewCards (Active Robots, Standby Robots, Faulted/Offline Units)
│   │   └── FleetDeviceTable (components/tables/FleetDeviceTable.tsx)
│   │       ├── Columns: Bot ID, IP Address, Firmware Version, Battery (V), GPS Fix, Safety Status
│   │       └── Actions: View Diagnostics / Reboot Node / Initiate OTA Update
│   │
│   ├── Tab 2: Hardware Node Health & Diagnostics
│   │   ├── NodeTopologyViewer (Visual dual-node diagram: ESP32 DevKit <-> ESP32-CAM <-> Gateway)
│   │   ├── DualNodeDiagnosticsCards
│   │   │   ├── ESP32 DevKit Card: FreeRTOS Task Stacks, Free Heap (KB), WiFi RSSI, Loop Latency
│   │   │   ├── ESP32-CAM Card: PSRAM Usage (4MB), Camera DMA Buffer, Current FPS, Stream Drop Rate
│   │   │   └── AI Microservice Card: GPU VRAM Allocation, CUDA Compute Utilization, Inference Latency
│   │   └── LiveConsoleLogViewer (Terminal component streaming raw backend & socket logs in real-time)
│   │
│   └── Tab 3: Over-The-Air (OTA) Firmware Deployment
│       ├── FirmwareUploadSection (Upload compiled .bin firmware binary for Drive MCU or Vision Node)
│       ├── TargetFleetSelector (Deploy to single robot or batch rollout to entire fleet)
│       ├── OTADeploymentProgressBar (Real-time flashing progress & checksum verification)
│       └── RollbackSafetySwitch (Automatic rollback to previous stable firmware if boot health check fails)
```
