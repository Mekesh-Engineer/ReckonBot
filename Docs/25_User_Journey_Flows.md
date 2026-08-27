# 25. User Journey Flows

## 1. Executive Summary

This document specifies the end-to-end user interaction sequences, operator onboarding flows, teleoperation lifecycles, geofence zone boundary transitions, and emergency safety interventions for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Operator Teleoperation Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor Operator as 👤 Human Operator
    participant UI as 💻 React Web Dashboard
    participant Backend as ⚙️ Flask Gateway
    participant ESP32 as 🚗 ESP32 DevKit (Drive)
    participant Motors as ⚡ L298N Motors

    Operator->>UI: Presses 'W' / Taps 'Forward' D-Pad
    UI->>Backend: GET /control?cmd=forward
    Backend->>ESP32: Forward HTTP GET /control?cmd=forward
    ESP32->>ESP32: Check Geofence (insideZone?) & Ultrasonic (<20cm?)
    ESP32->>Motors: Apply PWM (SPEED_FULL = 255 or SPEED_RESTRICTED = 100)
    ESP32-->>Backend: Return JSON {"status": "ok", "active_pwm": 255}
    Backend-->>UI: Confirm command execution

    Operator->>UI: Releases 'W' / Releases D-Pad
    UI->>Backend: GET /control?cmd=stop
    Backend->>ESP32: Forward /control?cmd=stop
    ESP32->>Motors: Apply PWM = 0 (Hard Stop)
```

---

## 3. Geofence Boundary Entry Flow

```text
[Vehicle Operating in Normal Zone]
  │  Speed: 100% PWM (255)
  │  Horn State: Allowed
  ▼
[Vehicle Crosses 15.0m Radius Boundary into Dispensary Quiet Zone]
  │
  ├─► ESP32 Haversine Engine Detects d <= 15.0m
  ├─► Motor PWM instantly capped to SPEED_RESTRICTED = 100 (~39%)
  ├─► Active Buzzer plays BZ_ENTRY (2 short 100ms beeps)
  ├─► Horn button inputs physically suppressed
  │
  ▼
[Telemetry Packet Transmitted to Backend]
  │  inside: true, zone: "Dispensary Quiet Zone"
  ▼
[Web Dashboard Updates]
  ├─► Status Banner transitions from GREEN to RED
  ├─► Proximity Meter displays "RESTRICTED ZONE ACTIVE"
  └─► Motor Gauges clamp to max 100 PWM
```

---

## 4. Emergency Collision Avoidance Intervention Flow

```mermaid
sequenceDiagram
    autonumber
    participant Cam as 📹 ESP32-CAM (Vision)
    participant AI as 🧠 FastAPI YOLOv8
    participant ESP32 as 🚗 ESP32 DevKit (Drive)
    participant UI as 💻 React Dashboard

    Cam->>AI: Streams MJPEG Video Frames
    AI->>AI: YOLOv8 localizes obstacle / pedestrian
    AI->>AI: Calculates distance d = 0.42m (< 0.5m critical threshold)
    AI->>ESP32: Urgent POST /control?cmd=stop
    ESP32->>ESP32: Clamp Motor PWM = 0 (Immediate Stop)
    ESP32->>ESP32: Trigger Rapid Alert Beeps (BZ_BLOCKED)
    AI->>UI: Push Red Bounding Box & Alert Callout
    UI->>UI: Flash Red Status Alert & Append to Event Log
```

---

## 5. Related Documentation

- [02_Features_and_Functionality.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/02_Features_and_Functionality.md) — System features.
- [11_AI_Agent_Workflows.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/11_AI_Agent_Workflows.md) — AI workflows.
- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — Frontend architecture.
