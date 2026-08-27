# 02. Operator Pages Specification

## 1. Executive Summary

This document specifies the technical design, UI/UX layout, components, and real-time state synchronization for the operator-facing interfaces of the **ReckonBot V2X** web command application:
- **Live Telemetry HUD (`/dashboard`)**
- **Teleoperation Cockpit (`/operator`)**

---

## 2. Live Telemetry HUD (`/dashboard`)

### 2.1 Purpose & Role Gating
Accessible to all authenticated roles (`Operator`, `Supervisor`, `Admin`, `Superadmin`). Serves as the primary operational telemetry dashboard, monitoring real-time vehicle speed, motor PWM duty cycles, GPS fix quality, geofence distance, battery voltage, and environmental conditions.

### 2.2 UI Component Layout
```text
DashboardPage (app/dashboard/page.tsx)
├── StatusBanner (components/alerts/StatusBanner.tsx)
│   ├── State: NORMAL (Green) / RESTRICTED ZONE (Amber) / EMERGENCY BRAKE (Red) / NO GPS (Blue)
│   └── Quick Metrics: Latency (ms), GPS Satellites, WiFi RSSI (dBm)
│
├── TopTelemetryRow
│   ├── MotorSpeedGauges (Dual animated SVG radial gauges for Left & Right Motors 0-255 PWM)
│   ├── GeofenceProximityBar (Linear progress meter displaying distance to nearest quiet zone in meters)
│   └── BatteryHealthGauge (3S Li-ion voltage [9.0V - 12.6V] + SoC percentage + SoH indicator)
│
├── MiddleSensorGrid (4-Card Metric Grid)
│   ├── GPSCard (Latitude, Longitude, Altitude, Speed km/h, HDOP precision)
│   ├── UltrasonicCard (Live HC-SR04 distance in cm with color-coded safety threshold)
│   ├── ProximityCard (4× IR sensor binary indicators: Front-Left, Front-Right, Rear-Left, Rear-Right)
│   └── EnvironmentCard (DHT11/22 Ambient Temperature °C & Humidity %RH)
│
└── BottomEventStream
    └── RecentAlertsList (Rolling list of the last 10 safety state transitions & auto-brake events)
```

---

## 3. Teleoperation Cockpit (`/operator`)

### 3.1 Purpose & Teleoperation Latency Budget
Provides dedicated low-latency teleoperation controls for rover driving and live camera monitoring. Teleoperation commands must achieve $<100\text{ms}$ round-trip latency over WebSocket or HTTP REST.

### 3.2 UI Component Layout
```text
OperatorCockpitPage (app/operator/page.tsx)
├── MainCockpitGrid (2-Column Responsive Layout)
│   │
│   ├── LeftColumn: Live Vision & AI HUD (60% width)
│   │   ├── VideoStreamContainer (components/video/LiveVideoPlayer.tsx)
│   │   │   ├── CanvasStreamRenderer (Renders proxied MJPEG stream /api/bot1/stream)
│   │   │   ├── BoundingBoxOverlay (YOLOv8 detected obstacles & persons with depth tags)
│   │   │   └── StreamStatusBar (FPS counter, resolution [640x480], bitrate & AI inference latency)
│   │   └── CameraControlsToolbar
│   │       ├── FlashlightToggle (Toggles ESP32-CAM on-board high-brightness LED)
│   │       ├── StreamQualitySelector (VGA 640x480 / QVGA 320x240)
│   │       └── SnapshotButton (Captures instant high-res JPEG frame)
│   │
│   └── RightColumn: Teleoperation & Actuation Panel (40% width)
│       ├── EmergencyStopSection
│       │   └── EmergencyStopButton (Large pulsing red button triggering instant 0 PWM cutoff)
│       ├── VirtualDirectionalSection
│       │   ├── VirtualDPad (Touch 8-way joystick: Forward, Back, Left, Right, Diagonals, Pivot)
│       │   └── SpeedPresetSelector (Full [255] / Restricted [100] / Creep [60])
│       ├── HornActuationSection
│       │   └── HornTriggerButton (Push-to-talk button with zone suppression feedback)
│       └── KeyboardReferenceHelper
│           └── KeyboardHelperBar (Visual keys: W/A/S/D = Drive, Space = Brake, H = Horn)
```
