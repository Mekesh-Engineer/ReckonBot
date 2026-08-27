# 11. AI Agent Workflows

## 1. Executive Summary

This document specifies the decision trees, state machines, autonomous workflows, and safety intervention protocols governing the AI perception engine of the **ReckonBot V2X** mobile robotics platform.

---

## 2. Autonomous Perception & Decision Workflow

```mermaid
flowchart TD
    FRAME_CAP["📷 ESP32-CAM Captures Frame\n(OV2640 → PSRAM VGA 640x480)"] --> STREAM["📡 Stream MJPEG over Wi-Fi (Port 81)"]
    STREAM --> PROXY["⚙️ Backend Orchestrator Proxies Stream\n(/api/bot1/stream)"]

    PROXY --> AI_ENGINE["🧠 AI Inference Engine Service\n(FastAPI + YOLOv8 + OpenCV)"]

    AI_ENGINE --> DETECT_OBSTACLE{"Obstacle or\nHuman Detected?"}

    DETECT_OBSTACLE -->|Yes| EVAL_DIST["Calculate Proximity & Distance (m)"]
    DETECT_OBSTACLE -->|No| NORMAL_DRIVE["Vehicle Maintains Normal Operation"]

    EVAL_DIST --> CHECK_CRITICAL{"Distance < 0.5m\n(Critical Proximity?)"}

    CHECK_CRITICAL -->|Yes| TRIG_ESTOP["🚨 Trigger Emergency Stop & Warning Alert\nPOST /control?cmd=stop to ESP32 DevKit"]
    CHECK_CRITICAL -->|No| WARN_LOG["⚠️ Log Proximity Warning on Web Dashboard"]

    TRIG_ESTOP --> ESP32_DRIVE["⚙️ ESP32 DevKit Cuts Motor PWM to 0 & Sounds Alert Beep"]
```

---

## 3. Detailed Agent State Machine

```text
[STATE: MONITORING]
  │  Frame rate: 15–30 FPS
  │  YOLOv8 bounding box inference active
  ▼
[STATE: OBJECT_DETECTED]
  │  Class: Person / Obstacle / Vehicle
  │  Confidence >= 0.50
  ▼
[EVALUATION: PROXIMITY_CHECK]
  ├─► Distance >= 1.5m  ──► Render green bounding box overlay on UI (Advisory)
  ├─► 0.5m <= d < 1.5m ──► Render yellow bounding box overlay on UI (Warning)
  └─► Distance < 0.5m   ──► [STATE: EMERGENCY_OVERRIDE]
                               │
                               ├─► Dispatch POST /control?cmd=stop to ESP32
                               ├─► Render red flashing bounding box overlay on UI
                               └─► Append incident record to rolling Event Log
```

---

## 4. Multi-Sensor Conflict Resolution Matrix

When the AI vision engine and onboard hardware sensors (HC-SR04 ultrasonic, IR sensors) provide conflicting hazard inputs, the system prioritizes safety via the **Most Restrictive Safety Policy**:

| AI Vision State | Ultrasonic State ($<20\text{ cm}$) | IR Sensor State | Resulting Motor Action |
| :---: | :---: | :---: | :--- |
| Clear | Clear | Clear | **Normal Drive** (PWM based on Geofence zone) |
| Hazard ($<0.5\text{m}$) | Clear | Clear | **Hard Stop** (AI Vision Triggered) |
| Clear | Hazard ($<20\text{ cm}$) | Clear | **Hard Stop** (Hardware Ultrasonic Auto-Brake) |
| Clear | Clear | Proximity Tripped | **Alignment Advisory** / Slow speed |
| Hazard ($<0.5\text{m}$) | Hazard ($<20\text{ cm}$) | Any | **Immediate Emergency Stop** (Dual Confirmation) |

---

## 5. Related Documentation

- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — AI system topology and model specifications.
- [14_AI_Ethics_and_Governance.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/14_AI_Ethics_and_Governance.md) — Human oversight and safety governance.
- [25_User_Journey_Flows.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/25_User_Journey_Flows.md) — Complete user interaction flows.
