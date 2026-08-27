# 01. Project Overview

## 1. Executive Summary

**ReckonBot V2X (GeoPace Edition)** is a full-stack, GPS-aware smart mobile robotics and Vehicle-to-Everything (V2X) platform designed to enforce automated physical safety policies while delivering real-time telemetry and low-latency video streaming to human operators. 

The system decouples real-time physical drive control and safety monitoring from heavy image acquisition and computer vision analytics across two dedicated processing units:
1. **Drive & Geofence Controller (`ESP32 DevKit`)**: Manages 4WD motor propulsion, differential steering, UART GPS acquisition, Haversine-based restricted zone enforcement, HC-SR04 ultrasonic range measurement, IR proximity detection, active buzzer alerts, environmental sensing, and local Wi-Fi telemetry reporting.
2. **Vision Node (`ESP32-CAM AI Thinker`)**: Dedicated high-framerate image acquisition module using external 4MB PSRAM to stream VGA (640×480) Motion-JPEG (MJPEG) video over Wi-Fi on port 81.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           ReckonBot V2X Platform                        │
├────────────────────────────────────┬────────────────────────────────────┤
│   Drive & Safety Node (ESP32)      │     Vision & AI Node (ESP32-CAM)   │
│   - GPS / Haversine Geofencing     │     - OV2640 VGA Video Acquisition │
│   - Motor PWM & Steering Control   │     - 4MB PSRAM Direct Buffering   │
│   - Ultrasonic & IR Proximity      │     - MJPEG Stream over Port 81    │
│   - Active Buzzer State Machine    │     - YOLOv8 Object/Human AI Vision│
└────────────────────────────────────┴────────────────────────────────────┘
```

---

## 2. Problem Statement

In educational, medical (hospitals, dispensaries), and industrial campus environments, mobile transport vehicles and rovers present critical operational hazards:
- **Inconsistent Speed & Noise Violations**: Manual compliance frequently fails, resulting in vehicles exceeding safe speed limits or sounding horns in sensitive quiet zones (e.g., hospital dispensaries, library perimeters, and classroom complexes).
- **Single-Point Safety Failures**: Standard autonomous rovers typically rely on a single sensor or optical camera, which fails under adverse lighting, satellite occlusion, or communication latency.
- **Microcontroller Resource Starvation**: Attempting to execute high-resolution video capture, motor PWM pulse generation, and high-frequency sensor parsing on a single microcontroller core causes task starvation, dropped control packets, and unsafe motor overrun.

---

## 3. Solution Overview

ReckonBot V2X resolves these operational hazards through an integrated multi-tiered safety, telemetry, and control architecture:

- 📍 **Automated GPS Geofencing**: Real-time Haversine distance calculations executed on-device automatically throttle motor PWM from 100% duty cycle (`SPEED_FULL = 255`) to ~39% duty cycle (`SPEED_RESTRICTED = 100`) inside designated quiet zones.
- 🔕 **Hardware Horn Suppression**: Physical push-button and web horn triggers are blocked inside restricted zones; unauthorized activation attempts trigger rapid 3-beep warning alerts (`BZ_BLOCKED`).
- 📏 **Multi-Tiered Obstacle Protection**: Combines 4× IR reflective sensors (short-range perimeter alignment), an HC-SR04 ultrasonic sensor (medium-range distance auto-braking at $< 20\text{ cm}$), and AI visual object detection ($< 0.5\text{m}$ critical stop).
- 📹 **Decoupled MJPEG Video Proxying**: ESP32-CAM buffers frames in external PSRAM and streams via port 81; an orchestrator backend proxies the stream (`/api/bot1/stream`) to resolve browser CORS and Mixed Content constraints.
- 🌐 **Responsive Command Dashboard**: React + Tailwind CSS web interface with live telemetry, dynamic geofence proximity meters, motor gauges, rolling event logs, and touch D-Pad / keyboard controls.

---

## 4. Project Objectives

1. **Deterministic Edge Safety**: Ensure motor speed throttling and horn blocking occur at the microcontroller firmware level, guaranteeing safety even during complete network disconnection.
2. **Sub-100ms Telemetry Pipeline**: Deliver continuous 500 ms status updates covering motor PWM, GPS fix, satellite count, distance to zone, ultrasonic distance, and uptime.
3. **Decoupled Processing Architecture**: Maintain motor control responsiveness by isolating video streaming to a dedicated ESP32-CAM module.
4. **Intuitive Operator Teleoperation**: Provide multi-modal control via touch-enabled virtual D-Pads and desktop keyboard shortcuts (`W`, `A`, `S`, `D`, `Space`, `H`).

---

## 5. System Capabilities & Scope

### 5.1 In-Scope Capabilities
- 4WD differential drive locomotion with variable PWM speed control.
- NMEA 0183 GPS sentence parsing over hardware UART.
- Dual-zone hardcoded geofence boundary calculation (College Campus & Dispensary Quiet Zone).
- Audio signaling state machine with distinct tones for zone entry, exit, horn honk, and blocked warnings.
- HC-SR04 microsecond echo pulse timing with $< 20\text{ cm}$ emergency auto-braking.
- Ambient environmental monitoring (temperature and humidity).
- Local 16×2 LCD status display via PCF8574 I2C adapter.
- Full-stack web dashboard with live video player and telemetry gauges.

### 5.2 Out-of-Scope (Non-Goals)
- Autonomous outdoor route pathfinding across arbitrary terrain (system is teleoperated with autonomous safety overrides).
- Real-time video encoding on the main drive controller ESP32.
- 5 GHz Wi-Fi connectivity (ESP32 hardware is limited to 2.4 GHz 802.11 b/g/n).

---

## 6. Implementation Status & Roadmap Alignment

| Subsystem | Specification Status | Architecture Type | Implementation Details |
| :--- | :---: | :---: | :--- |
| **Hardware Topology** | Complete | Physical / Edge | Dual ESP32 MCUs, L298N, NEO-6M, HC-SR04, 3S Li-ion battery. |
| **Drive Firmware** | Complete | Planned Specification | Cooperative non-blocking loop (`Drive_Geofence_ESP32.ino`). |
| **Vision Firmware** | Complete | Planned Specification | PSRAM MJPEG streamer (`Vision_ESP32CAM.ino`). |
| **Backend Gateway** | Complete | Planned Architecture | Flask 3.0 / Express 5 orchestrator with stream proxying. |
| **Web Dashboard** | Complete | Planned Architecture | React 19 + Tailwind CSS 4 client application. |
| **AI Inference** | Complete | Planned Architecture | Python FastAPI + YOLOv8 + OpenCV microservice. |

---

## 7. Related Documentation

- [02_Features_and_Functionality.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/02_Features_and_Functionality.md) — Exhaustive feature matrix and behavioral rules.
- [05_System_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md) — 5-layer end-to-end system architecture model.
- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Pinout tables and power distribution.
- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — AI vision and object detection architecture.
