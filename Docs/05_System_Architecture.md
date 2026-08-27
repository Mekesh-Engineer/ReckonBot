# 05. System Architecture

## 1. Executive Summary

This document defines the end-to-end multi-layer system architecture of the **ReckonBot V2X (GeoPace Edition)** mobile robotics platform. It specifies the 5 distinct architectural layers, data flows, control flows, inter-subsystem trust boundaries, and network topologies that enable real-time teleoperation, automated geofencing, and AI-assisted safety overrides.

---

## 2. 5-Tier Architecture Model

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                          5. Web Application Layer                         │
│   Next.js 15 App Router + React 19 + Tailwind CSS 4 Command Dashboard     │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │ REST APIs / SSE / Socket.IO (10Hz)
┌─────────────────────────────────────▼─────────────────────────────────────┐
│                          4. Communication Layer                           │
│  Node.js Express 5 Gateway, BullMQ, Socket.IO, Stream Proxy & Store       │
└──────────────────┬─────────────────────────────────────┬──────────────────┘
                   │ HTTP REST Commands (/control)       │ Proxied MJPEG Stream
┌──────────────────▼──────────────────┐   ┌──────────────▼──────────────────┐
│     2. Embedded Firmware Layer      │   │       3. AI / Vision Layer      │
│   ESP32 DevKit (Drive Controller)   │   │   ESP32-CAM + FastAPI/YOLOv8    │
└──────────────────┬──────────────────┘   └──────────────┬──────────────────┘
                   │ GPIO / PWM / UART                   │ Raw Video Frames
┌──────────────────▼─────────────────────────────────────▼──────────────────┐
│                            1. Hardware Layer                              │
│ 4WD Motors, L298N, NEO-6M GPS, HC-SR04, IR Sensors, DHT, Buzzer, 3S Batt  │
└───────────────────────────────────────────────────────────────────────────┘
```

### Layer Definitions:
1. **Layer 1 — Hardware Layer**: Physical electromechanical components (acrylic chassis, 4× DC TT motors, L298N driver, NEO-6M GPS, HC-SR04 ultrasonic sensor, 4× IR sensors, DHT sensor, active buzzer, I2C LCD, and 11.1V 3S Li-ion battery).
2. **Layer 2 — Embedded Firmware Layer**: C++ firmware on the ESP32 DevKit executing non-blocking cooperative multitasking: GPS NMEA sentence ingestion, Haversine zone checking, motor PWM modulation, ultrasonic timing, and local HTTP REST server.
3. **Layer 3 — AI / Vision Layer**: Decoupled vision processing combining the ESP32-CAM (capturing 640×480 MJPEG video into 4MB PSRAM) and an external FastAPI + YOLOv8 inference service detecting obstacles and pedestrians with monocular depth estimation.
4. **Layer 4 — Communication Layer**: Backend orchestrator handling REST routing, in-memory `TelemetryStore` caching, Server-Sent Events (SSE) broadcasting, Socket.IO 10Hz streaming, BullMQ task workers, and CORS video proxying (`/api/bot1/stream`).
5. **Layer 5 — Web Application Layer**: Next.js 15 (App Router) + React 19 web application providing live video rendering with AI bounding boxes, interactive motor gauges, geofence proximity meters, touch D-Pads, and role-gated page views.

---

## 3. End-to-End Data & Control Flow

### 3.1 Telemetry Ingestion Pipeline
1. NEO-6M emits NMEA sentences over UART2 (`GPIO16`) to ESP32 DevKit.
2. ESP32 parses coordinates, evaluates Haversine distance to geofences, and measures ultrasonic distance.
3. Every 500 ms, ESP32 DevKit POSTs telemetry JSON to the backend orchestrator (`POST /api/bot1/telemetry`).
4. Backend updates in-memory `TelemetryStore` and pushes updates to browser clients via SSE (`/api/bot1/events`) and Socket.IO.
5. React dashboard updates telemetry gauges, status banners, and rolling event logs.

### 3.2 Operator Teleoperation Pipeline
1. Operator taps Virtual D-Pad or presses keyboard keys (`W`,`A`,`S`,`D`,`Space`,`H`).
2. React frontend sends HTTP or Socket.IO command (`POST /api/bot1/control?cmd=forward`) to backend orchestrator.
3. Backend validates operator permissions and forwards command to ESP32 DevKit REST server.
4. ESP32 validates geofence constraints and applies LEDC PWM duty cycles to L298N H-Bridge.

### 3.3 AI Collision Override Pipeline
1. ESP32-CAM streams MJPEG frames on port 81 (`/stream`).
2. Backend proxies stream to AI inference engine.
3. YOLOv8 model localizes obstacles and calculates distance in meters.
4. If distance $< 0.5\text{m}$, AI engine dispatches `POST /control?cmd=stop` directly to ESP32 DevKit, immediately overriding motor PWM to 0.

---

## 4. Hardware/Software Boundaries & Network Topology

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Local 2.4 GHz Wi-Fi Subnet                      │
│                                                                        │
│   ┌─────────────────────┐                    ┌─────────────────────┐   │
│   │   ESP32 DevKit      │                    │     ESP32-CAM       │   │
│   │ (192.168.1.50:80)   │                    │ (192.168.1.51:81)   │   │
│   │ Drive & Geofence    │                    │ Dedicated MJPEG     │   │
│   └──────────┬──────────┘                    └──────────┬──────────┘   │
│              │ REST API / Telemetry                     │ MJPEG Stream │
│              ▼                                          ▼              │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │               Backend Gateway & Stream Proxy                   │   │
│   │               (Host IP: 192.168.1.100:5000)                    │   │
│   └──────────────────────────────┬─────────────────────────────────┘   │
│                                  │ REST / SSE / WebSockets / Proxy     │
│                                  ▼                                     │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │            Next.js Command Cockpit (Browser Client)            │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Failure Modes & Recovery Mechanisms

| Failure Mode | Detection Mechanism | Automated System Recovery |
| :--- | :--- | :--- |
| **GPS Satellite Loss** | `TinyGPSPlus.location.isValid() == false` | Maintain current speed restriction; display `WAITING FOR GPS FIX`. |
| **Ultrasonic Hazard** | Echo duration $< 1160\mu\text{s}$ ($< 20\text{ cm}$) | Immediate hardware brake (`PWM = 0`), trigger rapid alert beeps. |
| **Network Disconnection**| Frontend stale timer ($> 15\text{s}$ without SSE) | Disable UI controls, render `OFFLINE` status, attempt exponential backoff. |
| **Camera Feed Drop** | Stream proxy receives socket timeout | Attempt auto-reconnect; vehicle continues safe drive operation. |

---

## 6. Related Documentation

- [01_Project_Overview.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/01_Project_Overview.md) — Problem statement and overview.
- [03_Project_Structure.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/03_Project_Structure.md) — Source code directory organization.
- [04_Tech_Stack.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/04_Tech_Stack.md) — Master technology stack.
- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Hardware circuits and pinouts.
- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend gateway and proxy architecture.
- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — Frontend architecture.
- [Pages.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/Pages.md) — Master page inventory and specifications.
