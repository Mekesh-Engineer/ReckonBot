<p align="center">
  <img src="https://img.shields.io/badge/ReckonBot--V2X-Web%20Application-0052cc?style=for-the-badge&logo=react&logoColor=white" alt="ReckonBot Web Application" />
</p>

<h1 align="center">🌐 ReckonBot V2X — Web Application Architecture & Specification</h1>

<p align="center">
  <strong>Comprehensive Architecture, UI/UX Components, Telemetry Pipelines, REST APIs &amp; Control Interfaces</strong><br/>
  Detailed technical documentation of the full-stack web application, Flask/Express backend proxying, React + Tailwind CSS client dashboard, Server-Sent Events (SSE), WebSocket architecture, touch D-Pad controls, and real-time event logging.
</p>

> [!IMPORTANT]
> **Implementation Status**: This document details the **Planned Architecture** for the Web Application and Backend Gateway. A review of the repository indicates that the actual source code (e.g., React frontend, Flask/Express backend, APIs) is currently **Missing**. All features, UI components, and API endpoints described below are **Planned** or **Future Enhancements**.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4.0-38BDF8?style=flat-square&logo=tailwindcss" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Backend-Flask%203.0%20%2F%20Express%205-000000?style=flat-square&logo=flask" alt="Backend" />
  <img src="https://img.shields.io/badge/Protocol-REST%20%2B%20SSE-orange?style=flat-square" alt="Protocols" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## 📋 Table of Contents

- [1. Executive Overview](#1-executive-overview)
- [2. System Architecture](#2-system-architecture)
- [3. Frontend Architecture (React + Tailwind CSS)](#3-frontend-architecture-react--tailwind-css)
  - [3.1 UI Component Hierarchy](#31-ui-component-hierarchy)
  - [3.2 Dashboard & Live Telemetry Views](#32-dashboard--live-telemetry-views)
  - [3.3 Bot Teleoperation & Controls](#33-bot-teleoperation--controls)
  - [3.4 Video Streaming Interface & CORS Proxying](#34-video-streaming-interface--cors-proxying)
- [4. Backend Architecture (Flask Orchestrator & Gateway)](#4-backend-architecture-flask-orchestrator--gateway)
  - [4.1 Telemetry Store & Pub/Sub Pipeline](#41-telemetry-store--pubsub-pipeline)
  - [4.2 Stream Proxying Mechanism](#42-stream-proxying-mechanism)
- [5. API Design & Communication Protocols](#5-api-design--communication-protocols)
  - [5.1 REST Endpoints](#51-rest-endpoints)
  - [5.2 Server-Sent Events (SSE) & WebSocket Telemetry](#52-server-sent-events-sse--websocket-telemetry)
- [6. Teleoperation & Control Mappings](#6-teleoperation--control-mappings)
  - [6.1 Touch / Virtual D-Pad](#61-touch--virtual-d-pad)
  - [6.2 Desktop Keyboard Shortcuts](#62-desktop-keyboard-shortcuts)
- [7. Event Logging & Diagnostics](#7-event-logging--diagnostics)
- [8. Security & Failure Recovery](#8-security--failure-recovery)

---

## 1. Executive Overview

The **ReckonBot V2X Web Application** serves as the central command, telemetry visualization, and teleoperation hub for the ReckonBot robotic platform. It bridges human operators and edge microcontrollers by combining:
- High-frequency (500 ms) telemetry monitoring for GPS positioning, motor PWM, geofence status, ultrasonic distance, and environmental data.
- Low-latency, direct-to-browser video streaming with automated server-side CORS proxying.
- Multi-modal vehicle teleoperation via touch-enabled virtual D-Pads and desktop keyboard shortcuts.
- Real-time audit logging displaying timestamped safety state transitions and geofence alerts.

### 1.1 Current Implementation Status

A repository audit reveals that **no web application or backend code currently exists** in the repository. The React frontend, Flask/Express orchestrator, and all associated communication pipelines are **Missing** and must be considered **Planned Architecture**.

---

## 2. System Architecture

```mermaid
flowchart TD
    CLIENT["💻 React + Tailwind CSS Web Client\n(Browser Dashboard & Controls)"]
    
    subgraph BACKEND_GATEWAY["⚙️ Backend Orchestrator Gateway (Flask / Express)"]
        REST_ROUTER["REST API Router (/api/bot1/...)"]
        STREAM_PROXY["MJPEG Stream Proxy (/api/bot1/stream)"]
        SSE_BROKER["SSE / PubSub Telemetry Store"]
    end
    
    subgraph EDGE_NODES["🤖 Robotic Edge Nodes (Vehicle)"]
        ESP32_DRIVE["🚗 ESP32 DevKit (Drive & Safety MCU)\nREST /status, /control, /horn"]
        ESP32_CAM["📹 ESP32-CAM AI Thinker (Vision Node)\nMJPEG Stream on Port 81 (/stream)"]
    end

    CLIENT -->|HTTP GET/POST Commands| REST_ROUTER
    CLIENT -->|SSE Stream /api/bot1/events| SSE_BROKER
    CLIENT -->|Live Video Feed /api/bot1/stream| STREAM_PROXY

    REST_ROUTER -->|Forward Commands /control| ESP32_DRIVE
    ESP32_DRIVE -->|POST Telemetry /api/bot1/telemetry| REST_ROUTER
    REST_ROUTER -->|Update Cache & Publish| SSE_BROKER
    ESP32_CAM -->|Raw MJPEG Stream| STREAM_PROXY
```

---

## 3. Frontend Architecture (React + Tailwind CSS)

### 3.1 UI Component Hierarchy
```text
App
├── Navbar / Header (Theme toggle, Connection status, Bot selector)
├── Sidebar (Navigation: Dashboard, Controls, Geofence Map, Event Logs)
└── Main Content Container
    ├── System Status Banner (NORMAL / RESTRICTED ZONE / WAITING FOR FIX)
    ├── Telemetry Grid
    │   ├── Motor PWM Gauges (Left / Right animated arcs)
    │   ├── GPS & Geofence Card (Coords, Satellites, Distance-to-zone meter)
    │   ├── Obstacle & Proximity Card (Ultrasonic cm, 4x IR status)
    │   └── Environmental Card (Temperature, Humidity, System Uptime)
    ├── Live Video Player (ESP32-CAM MJPEG Stream + Overlays)
    ├── Teleoperation Panel (Touch D-Pad, Stop Button, Horn Toggle)
    └── Rolling Event Log Table (Last 50 timestamped events)
```

### 3.2 Dashboard & Live Telemetry Views
- **Status Banner**: Real-time indicator displaying active vehicle mode:
  - 🟢 `NORMAL OPERATION` (Full speed allowed, horn enabled).
  - 🔴 `RESTRICTED GEOFENCE ZONE` (PWM throttled to 100, horn physically blocked).
  - ⚪ `WAITING FOR GPS FIX` (Acquiring satellite lock).
- **Telemetry Gauges**: Left and Right motor PWM (0–255), Geofence distance meter (meters to boundary), and ultrasonic distance (cm).

### 3.3 Bot Teleoperation & Controls
- **Touch D-Pad**: Bidirectional controls for `Forward`, `Reverse`, `Pivot Left`, `Pivot Right`, `Forward-Left`, `Forward-Right`, `Stop`, and `Horn`.
- **Emergency Stop Button**: High-priority red action trigger immediately dispatching `/control?cmd=stop` and dropping motor PWM to 0.

### 3.4 Video Streaming Interface & CORS Proxying
To prevent browser security errors (Cross-Origin Resource Sharing and Mixed Content blocking), the frontend consumes video via `/api/bot1/stream` proxied by the backend rather than connecting directly to `http://<esp32-cam-ip>:81/stream`.

---

## 4. Backend Architecture (Flask Orchestrator & Gateway)

### 4.1 Telemetry Store & Pub/Sub Pipeline
The backend implements a thread-safe in-memory cache (`TelemetryStore`) using `threading.RLock` and `collections.deque(maxlen=250)` to buffer telemetry and broadcast updates to connected browser clients via Server-Sent Events (SSE).

### 4.2 Stream Proxying Mechanism
When `CAMERA_PROXY_ENABLE=1`, the backend opens an HTTP streaming connection using the `requests` library to the ESP32-CAM node (`http://<CAMERA_HOST>:81/stream`) and yields multi-part JPEG chunks directly to browser clients with `Content-Type: multipart/x-mixed-replace; boundary=frame`.

---

## 5. API Design & Communication Protocols

### 5.1 REST Endpoints

| Method | Endpoint | Description | Request / Query Parameters | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/status` | Fetches current vehicle telemetry snapshot | None | JSON object with telemetry state |
| `GET` | `/control` | Dispatches directional movement commands | `?cmd=forward\|reverse\|left\|right\|stop` | `{"status": "ok", "command": "forward"}` |
| `GET` | `/horn` | Toggles horn state | `?state=on\|off` | `{"status": "ok", "horn": "on", "allowed": true}` |
| `POST` | `/api/bot1/telemetry` | Ingests sensor JSON from robot | Body: Telemetry JSON (`X-API-Key` supported) | `{"status": "success", "received": true}` |
| `GET` | `/api/bot1/state` | Returns latest cached telemetry | None | JSON state object + staleness flag |
| `GET` | `/api/bot1/stream` | Proxied MJPEG camera feed | None | `multipart/x-mixed-replace` video stream |

### 5.2 Server-Sent Events (SSE) & WebSocket Telemetry
- **SSE Channel (`/api/bot1/events`)**: Pushes real-time JSON packets to clients upon telemetry arrival, reducing polling overhead.
- **WebSocket Channel (`/ws/telemetry`)** (*Planned Architecture*): Enables full-duplex telemetry and low-latency command streaming.

---

## 6. Teleoperation & Control Mappings

### 6.1 Touch / Virtual D-Pad
- Forward / Reverse / Left Pivot / Right Pivot / Stop.

### 6.2 Desktop Keyboard Shortcuts

| Key Binding | Vehicle Action | Motor Left Behavior | Motor Right Behavior |
| :--- | :--- | :--- | :--- |
| `W` / `↑` | Move Forward | Forward (`activePWM`) | Forward (`activePWM`) |
| `S` / `↓` | Move Backward | Reverse (`activePWM`) | Reverse (`activePWM`) |
| `A` / `←` | Pivot Left | Reverse (`activePWM`) | Forward (`activePWM`) |
| `D` / `→` | Pivot Right | Forward (`activePWM`) | Reverse (`activePWM`) |
| `Space` | Emergency Stop | Immediate Cutoff (`PWM = 0`) | Immediate Cutoff (`PWM = 0`) |
| `H` (hold) | Sound Horn | Active Buzzer ON (if allowed) | Active Buzzer ON (if allowed) |

---

## 7. Event Logging & Diagnostics

The web dashboard maintains a rolling in-memory buffer of the last **50 system events**:
- Timestamped geofence entry & exit transitions.
- Blocked horn attempts inside restricted zones.
- GPS fix acquisition and loss warnings.
- Obstacle auto-brake triggers ($< 20\text{ cm}$ ultrasonic or $< 0.5\text{m}$ AI vision).
- Camera node connection/disconnection logs.

---

## 8. Security & Failure Recovery

- **Stale Telemetry Detection**: If no telemetry packet is received for $> 15\text{ seconds}$, the dashboard flags the robot as `OFFLINE` and disables control buttons.
- **Pre-Shared API Key**: Ingestion endpoints validate optional `X-API-Key` headers (`INGEST_API_KEY`) to prevent unauthorized telemetry spoofing.
- **Auto-Reconnection**: The frontend SSE and video streams implement exponential backoff reconnection upon network dropouts.
