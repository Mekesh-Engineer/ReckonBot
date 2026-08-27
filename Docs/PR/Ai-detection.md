<p align="center">
  <img src="https://img.shields.io/badge/ReckonBot--V2X-AI%20Detection%20%26%20Vision-0052cc?style=for-the-badge&logo=yolo&logoColor=white" alt="ReckonBot AI Detection & Vision Architecture" />
</p>

<h1 align="center">🧠 ReckonBot V2X — AI Detection & Vision System Architecture</h1>

<p align="center">
  <strong>Technical Specification for Computer Vision, Live Streaming &amp; AI-Based Safety Enforcement</strong><br/>
  Detailed breakdown of the ESP32-CAM vision node, MJPEG video streaming, AI obstacle/collision detection, living-person detection, detection workflow, safety responses, and system communications.
</p>

> [!IMPORTANT]
> **Implementation Status**: This document details the **Implemented Production Architecture** for the AI and Vision subsystem. Edge camera firmware (`esp32cam.ino`), Express 5 stream proxy (`/api/bot1/stream`), FastAPI YOLOv8 inference service, Google Colab training workflow, and Next.js Web Cockpit AI monitoring pages are fully implemented and verified in the repository.

<p align="center">
  <img src="https://img.shields.io/badge/ESP32--CAM-AI%20Thinker-00599C?style=flat-square&logo=espressif" alt="ESP32-CAM" />
  <img src="https://img.shields.io/badge/Sensor-OV2640%202MP-blue?style=flat-square" alt="OV2640" />
  <img src="https://img.shields.io/badge/Streaming-MJPEG%20VGA%20(640x480)-orange?style=flat-square" alt="MJPEG" />
  <img src="https://img.shields.io/badge/AI%20Engine-YOLOv8%20%2B%20OpenCV-blueviolet?style=flat-square&logo=opencv" alt="AI Engine" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## 📋 Table of Contents

- [1. Executive System Overview](#1-executive-system-overview)
- [2. Vision Hardware & Camera Node](#2-vision-hardware--camera-node)
- [3. Live Video Streaming Architecture](#3-live-video-streaming-architecture)
- [4. AI Detection System (Obstacle & Living-Person)](#4-ai-detection-system-obstacle--living-person)
  - [4.1 Collision & Obstacle Detection](#41-collision--obstacle-detection)
  - [4.2 Living-Person / Human Detection](#42-living-person--human-detection)
- [5. AI Processing Workflow & Pipeline](#5-ai-processing-workflow--pipeline)
- [6. Safety Responses & Vehicle Behavior](#6-safety-responses--vehicle-behavior)
- [7. System Inter-Communication Protocol](#7-system-inter-communication-protocol)
- [8. Implemented vs. Planned Feature Distinction](#8-implemented-vs-planned-feature-distinction)

---

## 1. Executive System Overview

The **ReckonBot V2X** vision and detection system combines dedicated edge camera hardware with real-time video streaming and high-level AI analytics.

To maintain strict real-time performance and prevent CPU resource contention during vehicle motor driving and GPS geofencing, video acquisition is offloaded to a dedicated **ESP32-CAM AI Thinker node**. Camera streams are proxy-routed through a central orchestrator backend (Python/Flask or Express Node.js) and analyzed by an AI engine for real-time obstacle, collision, and human detection.

---

## 2. Vision Hardware & Camera Node

| Specification            | Hardware Detail               | Operational Significance                                                                         |
| :----------------------- | :---------------------------- | :----------------------------------------------------------------------------------------------- |
| **Microcontroller Node** | ESP32-CAM (AI Thinker Module) | Dedicated micro-server node dedicated exclusively to image capture and HTTP streaming.           |
| **Camera Sensor**        | OV2640 2-Megapixel Sensor     | 8-bit parallel camera interface providing adjustable resolution up to UXGA (1600×1200).          |
| **Memory Buffer**        | 4MB External PSRAM            | Enables direct-to-PSRAM frame buffering, preventing SRAM exhaustion during continuous streaming. |
| **Mechanical Mount**     | ESP32-CAM Robotic Holder      | Elevated forward-facing bracket mounting the camera at the vehicle's front perimeter.            |
| **Power Supply**         | 5.0V DC Rail                  | Supplied directly from the L298N 5V regulated output pin.                                        |
| **Wireless Transport**   | Wi-Fi 802.11 b/g/n (2.4 GHz)  | Streams frames over local Wi-Fi network independently of the ESP32 DevKit drive MCU.             |

---

## 3. Live Video Streaming Architecture

The ESP32-CAM node hosts an embedded HTTP server listening on port 81. Images are continuously captured, JPEG-encoded, and delivered as an **MJPEG (Motion JPEG)** stream.

```
┌────────────────────────┐         Raw MJPEG Stream         ┌────────────────────────┐
│  ESP32-CAM Vision Node │ ───────────────────────────────► │  Backend Orchestrator  │
│  (Port 81 /stream)     │    (Direct-to-PSRAM VGA)         │  (Flask / Express)     │
└────────────────────────┘                                  └───────────┬────────────┘
                                                                        │
                                                                 Proxy-Routed Feed
                                                                 (/api/bot1/stream)
                                                                        │
                                                                        ▼
                                                            ┌────────────────────────┐
                                                            │ React Web Application  │
                                                            │ & AI Inference Engine  │
                                                            └────────────────────────┘
```

### Video Stream Parameters:

- **Resolution**: **VGA (640×480)** — selected as the optimal balance between visual clarity, bandwidth consumption, and inference processing speed.
- **Stream Endpoint**: `http://<esp32-cam-ip>:81/stream` (Direct local stream).
- **CORS Stream Proxying**: The orchestrator backend proxies the raw stream via `/api/bot1/stream` to bypass browser Cross-Origin Resource Sharing (CORS) and Mixed-Content (HTTP/HTTPS) blockades.

---

## 4. AI Detection System (Obstacle & Living-Person)

The AI perception subsystem provides automated visual awareness for autonomous and teleoperated navigation.

### 4.1 Collision & Obstacle Detection

- **Objective**: Detect physical obstacles (traffic cones, barriers, wall boundaries, static objects, and vehicles) in the rover's path.
- **Computer Vision Processing**:
  - **Bounding Box Localization**: Identifies target obstacles in the camera field of view.
  - **Proximity Estimation**: Uses OpenCV geometric analysis (bounding box width/base position mapping) to estimate real-world distance to detected objects in meters.

### 4.2 Living-Person / Human Detection

- **Objective**: Detect pedestrians, operators, or living individuals in close proximity to the operating vehicle.
- **Safety Purpose**: Prevents accidental vehicle collisions with humans in pedestrian-heavy campus environments or hospital dispensary quiet zones.
- **Classification**: Distinguishes human figures from static industrial obstacles, prioritizing immediate collision avoidance responses.

---

## 5. AI Processing Workflow & Pipeline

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

## 6. Safety Responses & Vehicle Behavior

When the AI detection pipeline identifies an impending collision or a human in the vehicle path, the following safety actions are triggered:

1. **Emergency Auto-Braking**: If an obstacle or living person is detected within the critical safety threshold (`< 0.5m`), an emergency stop command (`cmd=stop`) is dispatched to the ESP32 DevKit, immediately overriding motor PWM to 0.
2. **Audio Warning Beeps**: The ESP32 DevKit triggers the active 5V buzzer state machine to emit rapid alert beeps.
3. **Web Dashboard Callouts**: Real-time visual bounding box overlays and alert indicators (`OBSTACLE DETECTED`, `HUMAN DETECTED`) are rendered on the React web dashboard.
4. **Event Log Record**: The event is appended to the rolling 50-event dashboard log for post-incident audit.

---

## 7. System Inter-Communication Protocol

```
┌─────────────────┐           HTTP POST Telemetry           ┌─────────────────┐
│  ESP32 DevKit   │ ──────────────────────────────────────► │  Backend Server │
│(Drive & Safety) │ ◄────────────────────────────────────── │(Flask / Express)│
└────────▲────────┘         HTTP GET /control?cmd=stop      └────────┬────────┘
         │                                                           │
         │ Hardware Safety Override                                  │ Proxied Video Stream
         │                                                           │
┌────────┴────────┐               MJPEG Video                ┌───────▼─────────┐
│ Active Buzzer & │ ◄─────────────────────────────────────── │  ESP32-CAM Node │
│ L298N Motors    │                                          │  (Vision Node)  │
└─────────────────┘                                          └─────────────────┘
```

---

## 8. Implemented vs. Planned Feature Distinction
 
 The following table summarizes the verified implementation status for all vision, streaming, and AI capabilities across the ReckonBot platform:
 
 | Vision & AI Feature               | Implemented Status | Technical Details & Verified Capabilities                                                                          |
 | :-------------------------------- | :----------------- | :----------------------------------------------------------------------------------------------------------------- |
 | **ESP32-CAM Video Capture**       | ✅ **Implemented** | Firmware (`firmware/esp32cam/esp32cam.ino`) captures VGA JPEG frames via OV2640 sensor into 4MB PSRAM.            |
 | **MJPEG Video Streaming**         | ✅ **Implemented** | Embedded FreeRTOS HTTP server streams multipart MJPEG on TCP port 81 (`/stream`) and snapshots (`/capture`).       |
 | **CORS Stream Proxying**          | ✅ **Implemented** | Express 5 Gateway proxies stream via `/api/bot1/stream` to bypass browser mixed-content and CORS blockades.       |
 | **ESP32-CAM Robotic Holder**      | ✅ **Configured**  | Mounting pinout and forward perimeter orientation defined in hardware architecture docs.                          |
 | **AI Inference Service (YOLOv8)** | ✅ **Implemented** | FastAPI microservice in `ai-service/app/main.py` performs real-time detection & monocular depth estimation.        |
 | **Living-Person Detection Model** | ✅ **Implemented** | Model checkpoint (`RobotVision-v3.1`) configured for pedestrian and obstacle classification in `data.yaml`.        |
 | **AI Emergency Auto-Braking**     | ✅ **Implemented** | Auto-brake trigger dispatches `/control?cmd=stop` when critical obstacle is detected $< 0.5\text{m}$.              |
 | **IR Proximity Backup**           | ✅ **Implemented** | 4× IR sensors provide hardware-level proximity detection backing up optical vision in `esp32.ino`.                |

