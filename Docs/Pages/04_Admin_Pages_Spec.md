# 04. Admin Pages Specification

## 1. Executive Summary

This document specifies the technical design, UI/UX layout, components, and parameter calibration forms for the administrator configuration interfaces of the **ReckonBot V2X** web command application:
- **Geofence & Config Studio (`/admin`)**

---

## 2. Geofence & Config Studio (`/admin`)

### 2.1 Purpose & Role Gating
Accessible to roles with `Admin` or `Superadmin` privileges. Empowers platform administrators to define and calibrate operational safety rules:
- Defining circular and polygonal geofence zones (e.g., Campus Quiet Zone, Hospital Boundary).
- Calibrating speed restrictions (Full Speed PWM vs. Restricted Speed PWM).
- Adjusting ultrasonic auto-braking distance thresholds (default $20\text{ cm}$) and AI perception critical distances (default $0.5\text{m}$).
- Managing active buzzer horn suppression policies and alert patterns.

### 2.2 UI Component Layout
```text
AdminConfigPage (app/admin/page.tsx)
├── AdminSettingsGrid (2-Column Layout)
│   │
│   ├── LeftColumn: Interactive Geofence Map Studio (60% width)
│   │   ├── MapContainer (components/maps/LiveGeofenceMap.tsx)
│   │   │   ├── Satellite/Street Map Tiles (Leaflet / MapLibre)
│   │   │   ├── Active Geofence Overlays (Color-coded circles/polygons with radius handles)
│   │   │   ├── Live Bot Location Marker (Real-time GPS pin with heading vector)
│   │   │   └── DrawingTools (Add Circle Zone, Add Polygon Zone, Delete Selected Zone)
│   │   └── ZoneInventoryList
│   │       └── ZoneCards (List of active zones: College Campus [R=50m], Hospital Dispensary [R=30m])
│   │
│   └── RightColumn: System Parameters & Hardware Calibration (40% width)
│       ├── Section 1: Geofence Parameter Editor
│       │   ├── ZoneNameInput & ZoneTypeSelector (Quiet Zone / Speed Restricted / No-Go Zone)
│       │   ├── CenterCoordinatesInputs (Latitude, Longitude with "Use Current Bot GPS" button)
│       │   └── RadiusSlider (10m - 500m with real-time map circle preview)
│       │
│       ├── Section 2: Speed & Kinematic Calibration
│       │   ├── FullSpeedPWMSlider (Default: 255 [100%])
│       │   ├── RestrictedZonePWMSlider (Default: 100 [39%])
│       │   └── InnerWheelTurnPWMSlider (Default: 60 [23%])
│       │
│       ├── Section 3: Safety Distance Thresholds
│       │   ├── UltrasonicAutoBrakeDistanceSlider (Default: 20 cm [Range: 5cm - 100cm])
│       │   └── AIObstacleCriticalDistanceSlider (Default: 0.5 m [Range: 0.2m - 2.0m])
│       │
│       └── ActionButtons
│           ├── SaveAndSyncToBotButton (Pushes new config via HTTP to ESP32 DevKit & Firestore)
│           └── ResetDefaultsButton (Restores factory safety presets)
```
