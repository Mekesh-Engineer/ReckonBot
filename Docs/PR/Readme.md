<p align="center">
  <img src="https://img.shields.io/badge/ReckonBot--V2X-Mission%20Control-0052cc?style=for-the-badge&logo=robot&logoColor=white" alt="ReckonBot V2X" />
</p>

<h1 align="center">🤖 ReckonBot V2X — Master Mission Control Platform</h1>

<p align="center">
  <strong>Production-Ready Autonomous &amp; Teleoperated Vehicle Cockpit, V2X Geofencing, Dual-Redundancy Auto-Brake, YOLOv8 AI Perception &amp; Real-Time Cloud Telemetry</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.3.1-black?style=flat-square&logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/TailwindCSS-4.0-38BDF8?style=flat-square&logo=tailwindcss" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Express-5.0-lightgrey?style=flat-square&logo=express" alt="Express 5" />
  <img src="https://img.shields.io/badge/FastAPI-0.141-009688?style=flat-square&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PyTorch-YOLOv8-EE4C2C?style=flat-square&logo=pytorch" alt="PyTorch YOLOv8" />
  <img src="https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFA611?style=flat-square&logo=firebase" alt="Firebase" />
  <img src="https://img.shields.io/badge/Socket.IO-4.8-white?style=flat-square&logo=socket.io" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/BullMQ-Redis-DC382D?style=flat-square&logo=redis" alt="Redis BullMQ" />
  <img src="https://img.shields.io/badge/ESP32-FreeRTOS-E7352C?style=flat-square&logo=espressif" alt="ESP32" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## 📋 Table of Contents

- [1. Executive Overview \& Objectives](#1-executive-overview--objectives)
- [2. Key Features \& Capabilities](#2-key-features--capabilities)
- [3. Technology Stack Matrix](#3-technology-stack-matrix)
- [4. System Architecture \& Data Flow Diagrams](#4-system-architecture--data-flow-diagrams)
  - [4.1 End-to-End System Architecture](#41-end-to-end-system-architecture)
  - [4.2 Real-Time Telemetry \& Control Data Flow](#42-real-time-telemetry--control-data-flow)
  - [4.3 Dual-Redundancy Emergency Auto-Brake Pipeline](#43-dual-redundancy-emergency-auto-brake-pipeline)
  - [4.4 Firebase Authentication \& RBAC Workflow](#44-firebase-authentication--rbac-workflow)
  - [4.5 Dual-Source Live Video Stream Switching Workflow](#45-dual-source-live-video-stream-switching-workflow)
- [5. Frontend Architecture (Next.js 15 Cockpit)](#5-frontend-architecture-nextjs-15-cockpit)
  - [5.1 UI Page Hierarchy \& Navigation](#51-ui-page-hierarchy--navigation)
  - [5.2 Reusable Component Catalog](#52-reusable-component-catalog)
  - [5.3 Zustand State Management Layer](#53-zustand-state-management-layer)
- [6. Backend Gateway Architecture (Express 5)](#6-backend-gateway-architecture-express-5)
  - [6.1 Gateway Controllers \& Routes](#61-gateway-controllers--routes)
  - [6.2 Point-in-Polygon \& Haversine Geofence Engine](#62-point-in-polygon--haversine-geofence-engine)
  - [6.3 BullMQ + Redis Time-Series Archival Pipeline](#63-bullmq--redis-time-series-archival-pipeline)
  - [6.4 Active Hardware Watchdog](#64-active-hardware-watchdog)
- [7. AI Perception Microservice (FastAPI + YOLOv8)](#7-ai-perception-microservice-fastapi--yolov8)
  - [7.1 Real-Time Object Detection \& Monocular Depth Trigonometry](#71-real-time-object-detection--monocular-depth-trigonometry)
  - [7.2 Sub-50ms Collision Guard Emergency Braking](#72-sub-50ms-collision-guard-emergency-braking)
- [8. Firebase Cloud Architecture \& Security Model](#8-firebase-cloud-architecture--security-model)
  - [8.1 Cloud Firestore Collections Schema](#81-cloud-firestore-collections-schema)
  - [8.2 Composite Query Indexes](#82-composite-query-indexes)
  - [8.3 Hardened Security Rules](#83-hardened-security-rules)
- [9. Hardware Edge Architecture \& Firmware (ESP32)](#9-hardware-edge-architecture--firmware-esp32)
  - [9.1 ESP32 Drive MCU (FreeRTOS 4-Task Topology)](#91-esp32-drive-mcu-freertos-4-task-topology)
  - [9.2 ESP32-CAM Video Node](#92-esp32-cam-video-node)
- [10. Complete REST API \& WebSocket Contract](#10-complete-rest-api--websocket-contract)
- [11. Environment Configuration Reference](#11-environment-configuration-reference)
- [12. Local Development \& Installation Guide](#12-local-development--installation-guide)
  - [12.1 Prerequisites](#121-prerequisites)
  - [12.2 Option A: Running All Services with Docker Compose (Recommended)](#122-option-a-running-all-services-with-docker-compose-recommended)
  - [12.3 Option B: Running Standalone Locally](#123-option-b-running-standalone-locally)
- [13. Firebase Project Setup \& CLI Deployment](#13-firebase-project-setup--cli-deployment)
- [14. Testing, Validation \& Quality Assurance](#14-testing-validation--quality-assurance)
- [15. Security Threat Modeling \& Countermeasures](#15-security-threat-modeling--countermeasures)
- [16. Error Handling \& Troubleshooting Guide](#16-error-handling--troubleshooting-guide)
- [17. Project Folder Structure](#17-project-folder-structure)
- [18. Roadmap \& Future Enhancements](#18-roadmap--future-enhancements)
- [19. License \& Project Credits](#19-license--project-credits)

---

## 1. Executive Overview & Objectives

**ReckonBot V2X** is an enterprise-grade autonomous mobile robot (AMR) and teleoperated ground vehicle platform engineered for high-reliability inspection, perimeter surveillance, and V2X smart-city navigation.

The platform bridges physical embedded robotics with cloud infrastructure by combining:
1. **10Hz Sub-20ms Telemetry Pipeline**: Real-time streaming of GPS, 4-channel motor PWM, HC-SR04 sonar, 4x IR obstacle proximity, DHT11 climate sensors, battery state-of-charge, and Wi-Fi RSSI.
2. **Dual-Redundancy Auto-Brake**: Zero-latency on-chip ultrasonic braking ($<20\text{ cm}$) combined with vision-based YOLOv8 geometric depth E-Stop ($\le 0.5\text{ m}$).
3. **V2X Geofencing & Quiet Zone Enforcement**: Automated vehicle speed clamping to 100 PWM and hardware buzzer horn muting when entering hospital or pedestrian quiet zones.
4. **Dual-Source Camera Cockpit**: Real-time switching between the remote **ESP32-CAM (MJPEG network stream)** and local **Laptop/Auxiliary Webcams (HTML5 WebRTC `getUserMedia`)**.
5. **Zero-Mock Production Integrity**: 100% real-time data flow backed by **Firebase Authentication**, **Cloud Firestore**, **Express 5 Gateway**, and **Redis BullMQ**.

---

## 2. Key Features & Capabilities

<table>
  <tr>
    <th width="30%">Feature Category</th>
    <th width="70%">Description &amp; Implementation Details</th>
  </tr>
  <tr>
    <td><strong>🕹️ Multi-Modal Teleoperation</strong></td>
    <td>Low-latency vehicle control via touch-enabled PUBG-style joysticks, virtual D-Pads, and desktop keyboard shortcuts (<code>W/A/S/D</code> / <code>Space</code> for E-Stop). Dead-man safety timer auto-stops vehicle if communication stalls.</td>
  </tr>
  <tr>
    <td><strong>📹 Dual-Source Video Player</strong></td>
    <td>Seamless one-click toggling between the remote ESP32-CAM MJPEG stream and local built-in laptop webcams. Features mirror mode flipping, hardware media track cleanup, and live FPS counters.</td>
  </tr>
  <tr>
    <td><strong>🧠 YOLOv8 AI Perception</strong></td>
    <td>PyTorch YOLOv8 object detection paired with trigonometric monocular depth estimation ($d = (f \cdot H) / h$). Detects 8 obstacle classes (Person, Cone, Barrier, Vehicle, Chair, Table, Dog, Cat) and dispatches sub-50ms E-stops.</td>
  </tr>
  <tr>
    <td><strong>🌐 V2X Geofence Engine</strong></td>
    <td>Real-time Point-in-Polygon (Ray-Casting) and spherical Haversine proximity engine that caps speed limits (100 PWM) and mutes the vehicle horn inside designated quiet zones.</td>
  </tr>
  <tr>
    <td><strong>🗺️ Dual GIS Mapping Trackers</strong></td>
    <td>Interactive <strong>Leaflet Tactical GIS Map</strong> (with OSRM route waypoint generation) and <strong>Canvas Google GIS Live Tracker</strong> with live position markers and motion breadcrumbs.</td>
  </tr>
  <tr>
    <td><strong>🛡️ Dual-Redundancy Safety</strong></td>
    <td>Hardware-level FreeRTOS sonar interlock ($<20\text{ cm}$) acts as primary physical safety. Software/AI depth interlock ($\le 0.5\text{ m}$) acts as secondary optical safety.</td>
  </tr>
  <tr>
    <td><strong>📊 23-Column Audit &amp; Reporting</strong></td>
    <td>Historical query engine fetching hundreds of real time-series records from Cloud Firestore for comprehensive 23-column CSV and JSON compliance dossier exports.</td>
  </tr>
  <tr>
    <td><strong>🔒 Firebase Security &amp; RBAC</strong></td>
    <td>Production Firebase Auth with custom claims (`role: 'admin'`), hardened least-privilege `firestore.rules`, and composite index optimization.</td>
  </tr>
</table>

---

## 3. Technology Stack Matrix

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ 1. Frontend Client Tier (Next.js 15 Web Cockpit :3000)                        │
│    • Framework: Next.js 16.3.1 (App Router + Turbopack) & React 19.2.8        │
│    • Styling: Tailwind CSS 4.0, Vanilla CSS Tokens (variables.css)             │
│    • State Management: Zustand 5.0 (useSystemStore, useAuthStore, useVideoStore)│
│    • GIS / Maps: Leaflet 1.9.4, Leaflet-RotatedMarker, CartoDB Dark Matter, OSRM│
│    • Icons & Visuals: Lucide React, Framer Motion                             │
├────────────────────────────────────────────────────────────────────────────────┤
│ 2. Backend Gateway & Broker Tier (Express 5 :5000)                             │
│    • Runtime: Node.js 22 LTS (NodeNext / ES2022 TypeScript)                   │
│    • Web Framework: Express 5.0 with Helmet & Whitelisted CORS                 │
│    • Real-Time Sockets: Socket.IO 4.8.3 with Handshake Auth Verification       │
│    • Queue & Cache: Redis 7.4-Alpine + BullMQ 5.0                             │
│    • Database Client: Firebase Admin SDK 12.7 (Firestore bulkWriter)          │
│    • Logging: Pino 9.0 Structured RFC 5424 JSON Logger                        │
├────────────────────────────────────────────────────────────────────────────────┤
│ 3. AI Perception Microservice Tier (FastAPI :8000)                             │
│    • Framework: Python 3.11 + FastAPI + Uvicorn Async Server                  │
│    • Model Architecture: Ultralytics YOLOv8 (yolov8n.pt / ONNX)                │
│    • Computer Vision: OpenCV 4.10, Pillow 10.4, NumPy 2.0                      │
│    • Streaming Protocols: Multipart MJPEG (:8000/api/ai/annotated-stream)      │
│      and WebSockets (:8000/ws/detections @ 20Hz)                               │
├────────────────────────────────────────────────────────────────────────────────┤
│ 4. Cloud Infrastructure & Database Tier                                        │
│    • Auth: Firebase Authentication (Email/Password & Google OAuth 2.0)         │
│    • Database: Cloud Firestore (Time-Series, Incidents, Geofences, Configs)    │
│    • Storage: Firebase Cloud Storage (Optical frame evidence & export dossiers)│
│    • Hosting: Firebase Hosting with edge security headers                      │
├────────────────────────────────────────────────────────────────────────────────┤
│ 5. Hardware Edge Embedded Tier                                                 │
│    • Drive MCU: ESP32-WROOM-32 DevKit (FreeRTOS 4-Task Multithreading)         │
│    • Actuation: L298N Dual H-Bridge Motor Driver (4x DC Geared Motors)         │
│    • Vision Node: ESP32-CAM (AI-Thinker OV2640 VGA MJPEG Video Server :81)     │
│    • Sensors: HC-SR04 Ultrasonic Sonar, 4x IR Proximity, NEO-6M GPS, DHT11    │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. System Architecture & Data Flow Diagrams

### 4.1 End-to-End System Architecture

```mermaid
flowchart TB
    subgraph Hardware ["1. Hardware Edge Subsystem"]
        ESP32Drive["ESP32 Drive DevKit (Port 80)<br/>- FreeRTOS 4-Task Multithreading<br/>- L298N Motor PWM H-Bridge<br/>- HC-SR04 Sonar Auto-Brake (under 20cm)<br/>- 4x IR Proximity Sensors<br/>- NEO-6M GPS and DHT11 Temp/Humidity<br/>- Active Buzzer (Quiet Zone Interlock)"]
        ESP32Cam["ESP32-CAM Vision Node (Port 81)<br/>- OV2640 Image Sensor<br/>- 640x480 MJPEG Video Server"]
    end

    subgraph Gateway ["2. Backend Gateway and Broker (Port 5000)"]
        ExpressCore["Express 5 REST API<br/>- Zod Schema and API Key Validation<br/>- Device Client Connection Pool<br/>- Geofence Ray-Casting and Haversine Engine<br/>- Firebase Admin SDK Token Interceptor"]
        SocketServer["Socket.IO 10Hz Broadcaster<br/>- Room: bot:telemetry<br/>- Handshake Token Verification"]
        BullMQArchiver["BullMQ Queue + Redis (Port 6379)<br/>- Telemetry Batch Archival (bulkWriter)<br/>- 7-Day TTL Retention Pruner"]
        Watchdog["Active 3s Hardware Watchdog<br/>- Probes Port 80 /status on ESP32"]
    end

    subgraph AIService ["3. AI Perception Microservice (Port 8000)"]
        FastAPICore["FastAPI Microservice<br/>- YOLOv8 8-Class Object Detection<br/>- Monocular Depth Estimator<br/>- Sub-50ms Async HTTP E-Stop<br/>- WebSocket Detection Stream (Port 8000/ws/detections)<br/>- MJPEG Annotated Video Feed"]
    end

    subgraph CloudInfra ["4. Firebase Cloud Infrastructure"]
        FBAuth["Firebase Authentication<br/>- Custom Claims (role: 'admin')"]
        FirestoreDB["Cloud Firestore<br/>- /telemetry (10Hz Snapshots)<br/>- /incidents (Audited Auto-Brake Logs)<br/>- /events (Chronological Mission Logs)<br/>- /geofences (Polygons and Circles)<br/>- /configurations (Safety Thresholds)<br/>- /users (Operator Profiles)"]
        FBStorage["Firebase Cloud Storage<br/>- Incident Frame Captures"]
    end

    subgraph WebCockpit ["5. Next.js 15 Web Cockpit (Port 3000)"]
        ZustandStores["Zustand State Layer<br/>- useSystemStore (10Hz Telemetry)<br/>- useAuthStore (Firebase User and RBAC)<br/>- useVideoStore (FPS and Camera Source)<br/>- useAlertStore (Toasts and Auto-Brake)"]
        Views["Admin Cockpit UI<br/>- PUBG D-Pad Teleoperation<br/>- Leaflet and Google Maps GIS<br/>- Dual-Source Camera Player<br/>- 23-Column Compliance Reports"]
    end

    ESP32Drive -->|"POST 10Hz Telemetry"| ExpressCore
    ESP32Cam -->|"MJPEG Video Stream"| ExpressCore
    ESP32Cam -->|"Frame Ingestion (30 FPS)"| FastAPICore
    FastAPICore -->|"Asynchronous E-Stop (under 50ms)"| ESP32Drive
    ExpressCore --> SocketServer
    ExpressCore -->|"Enqueues Snapshots"| BullMQArchiver
    BullMQArchiver -->|"Batch Commit"| FirestoreDB
    SocketServer -->|"Socket.IO (10Hz)"| ZustandStores
    FastAPICore -->|"WebSocket (20Hz)"| ZustandStores
    FirestoreDB -->|"onSnapshot Live Subscriptions"| Views
    FBAuth -->|"ID Token Verification"| ExpressCore
    ZustandStores --> Views
```

---

### 4.2 Real-Time Telemetry & Control Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor Operator as Admin Operator
    participant UI as Web Cockpit (Port 3000)
    participant Socket as Socket.IO Broker (Port 5000)
    participant Gateway as Express Gateway (Port 5000)
    participant MCU as ESP32 Drive MCU (Port 80)
    participant Redis as Redis / BullMQ
    participant Firestore as Cloud Firestore

    Note over MCU, Gateway: 10Hz Telemetry Ingestion Loop
    MCU->>Gateway: POST /api/bot1/telemetry (X-API-Key: secret)
    Gateway->>Gateway: geofenceEngine.evaluate(lat, lon)
    Gateway->>Socket: io.to('bot:telemetry').emit('telemetry:update', snapshot)
    Socket-->>UI: useSystemStore.setTelemetry(snapshot)
    Gateway->>Redis: Enqueue batch (every 5s or 20 samples)
    Redis->>Firestore: Bulk write commit to /telemetry

    Note over Operator, MCU: Teleoperation Command Loop
    Operator->>UI: Presses 'W' / Touch D-Pad (Forward, 200 PWM)
    UI->>Socket: socket.emit('control:command', { cmd: 'forward', pwm: 200 })
    Socket->>Gateway: Intercepts command & checks geofence speed limit
    Gateway->>MCU: GET /control?cmd=forward&pwm=200
    MCU->>MCU: L298N H-Bridge applies PWM to motors
    MCU-->>Gateway: HTTP 200 OK
    Gateway-->>UI: socket.emit('control:ack', { status: 'dispatched' })
```

---

### 4.3 Dual-Redundancy Emergency Auto-Brake Pipeline

```mermaid
flowchart TD
    subgraph PrimaryHardware ["Tier 1: Physical Sonar Interlock (under 20cm)"]
        Sonar["HC-SR04 Ultrasonic Sonar<br/>Trigger at 20Hz (Task 2)"] --> DistCheck{"Distance under 20cm?"}
        DistCheck -- YES --> HardwareBrake["ESP32 FreeRTOS Interrupt<br/>- Motor PWM Clamped to 0<br/>- Active Buzzer Warning Beep<br/>- Sets isObstacleDetected = true"]
        DistCheck -- NO --> MotorNominal["Normal Motor Execution"]
    end

    subgraph SecondaryAI ["Tier 2: Optical YOLOv8 Interlock (under 0.5m)"]
        Camera["ESP32-CAM Stream<br/>30 FPS VGA"] --> YOLO["YOLOv8 Detection<br/>8 Obstacle Classes"]
        YOLO --> DepthTrig["Trigonometric Monocular Depth:<br/>d = (f * H_real) / h_bbox"]
        DepthTrig --> DepthCheck{"Estimated Distance under 0.5m?"}
        DepthCheck -- YES --> FastAPIEStop["FastAPI Collision Guard<br/>Async HTTP GET :80/control?cmd=stop<br/>Dispatched in under 50ms"]
        DepthCheck -- NO --> VideoOverlay["Annotate Bounding Boxes & Render"]
    end

    HardwareBrake --> LogIncident["Telemetry POST Ingestion<br/>Logged to Cloud Firestore /incidents"]
    FastAPIEStop --> HardwareBrake
```

---

### 4.4 Firebase Authentication & RBAC Workflow

```mermaid
sequenceDiagram
    autonumber
    actor User as Admin Operator
    participant App as Next.js Web Client
    participant AuthStore as Zustand authStore
    participant FBAuth as Firebase Auth
    participant Gateway as Express Backend Gateway
    participant Firestore as Cloud Firestore

    User->>App: Enters credentials / Continues with Google
    App->>FBAuth: signInWithEmailAndPassword() / signInWithPopup()
    FBAuth-->>App: Returns FirebaseUser & ID Token (JWT)
    App->>AuthStore: login(email, displayName, photoURL, 'admin', uid)
    App->>Firestore: firestoreService.syncUserProfile(uid, metadata)
    Firestore-->>App: Profile synced in /users/{uid}
    
    Note over App, Gateway: Authenticated API Dispatch
    App->>Gateway: POST /api/bot1/control (Authorization: Bearer ID_TOKEN)
    Gateway->>FBAuth: authAdmin.verifyIdToken(token)
    FBAuth-->>Gateway: Returns DecodedToken { uid, email, role: 'admin' }
    Gateway->>Gateway: Verifies admin/operator role claims
    Gateway-->>App: HTTP 200 OK (Command Dispatched)
```

---

### 4.5 Dual-Source Live Video Stream Switching Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Operator as Operator
    participant UI as LiveVideoPlayer Component
    participant VideoStore as Zustand videoStore
    participant Browser as Browser MediaDevices API
    participant CamMCU as ESP32-CAM (Port 81)

    Note over UI, CamMCU: Default State: ESP32-CAM Network Stream Active
    UI->>CamMCU: Loads image element (HTTP Port 81 Stream)
    CamMCU-->>UI: Continuous Multipart MJPEG Stream

    Note over Operator, UI: User Switches to Laptop Webcam
    Operator->>UI: Clicks [WEBCAM] Segmented Button
    UI->>VideoStore: setCameraSource('webcam')
    UI->>Browser: navigator.mediaDevices.getUserMedia({ video: true })
    Browser-->>UI: Returns MediaStream object
    UI->>UI: Attaches MediaStream to video element (autoPlay playsInline muted)
    UI->>UI: Updates HUD to "RES: 1280x720 HD • WEBCAM WebRTC"

    Note over Operator, UI: User Switches Back to ESP32-CAM
    Operator->>UI: Clicks [ESP32] Segmented Button
    UI->>VideoStore: setCameraSource('esp32')
    UI->>Browser: stream.getTracks().forEach(track => track.stop())
    Note over Browser: Hardware Camera LED turns OFF immediately
    UI->>CamMCU: Resumes image element MJPEG Stream on Port 81
    UI->>UI: Updates HUD to "RES: 640x480 VGA JPEG • PORT 81"
```

---

## 5. Frontend Architecture (Next.js 15 Cockpit)

### 5.1 UI Page Hierarchy & Navigation

```
src/app/
├── (public)/                       # Publicly Accessible Routes
│   ├── page.tsx                    # Interactive 3D Rover Landing Showcase
│   ├── about/page.tsx              # Mission, Team & Project Overview
│   ├── architecture/page.tsx       # System Architecture & Topology Explorer
│   ├── documentation/page.tsx      # Embedded API & Hardware Documentation
│   ├── features/page.tsx           # Feature Matrix & Deep-Dive
│   ├── technology/page.tsx         # Full-Stack Engineering Tech Specifications
│   └── login/page.tsx              # Firebase Auth & Google OAuth Command Login
│
├── (admin)/admin/                  # Protected Mission Control Pages (Auth Guarded)
│   ├── layout.tsx                  # Global Admin Shell + 10Hz Telemetry Subscriber
│   ├── page.tsx                    # Unified Cockpit Overview & Speed Gauges
│   ├── telemetry/page.tsx          # 23-Channel Real-Time Diagnostic Matrix
│   ├── control/page.tsx            # PUBG Touch Joysticks & Keyboard Teleoperation
│   ├── location/page.tsx           # Leaflet Tactical GIS Map & Waypoint Routing
│   ├── live/page.tsx               # Canvas Google GIS Live Tracking & Breadcrumbs
│   ├── vision/page.tsx             # Dual-Source Video Feed & YOLOv8 Bounding Boxes
│   ├── ai/page.tsx                 # AI Perception Taxonomy & Latency Telemetry
│   ├── alerts/page.tsx             # Safety Incident Resolver & Auto-Brake Audit
│   ├── events/page.tsx             # Immutable Mission Event Stream & Audit Log
│   ├── geofence/page.tsx           # Geofence Polygon Builder & Speed Limit Clamps
│   ├── configuration/page.tsx      # Vehicle Safety Threshold Calibrator
│   ├── devices/page.tsx            # Multi-Node Fleet Subsystem Diagnostics
│   ├── network/page.tsx            # Wi-Fi RSSI, Signal Dropouts & Latency Monitor
│   ├── reports/page.tsx            # 23-Column CSV & JSON Compliance Dossier Export
│   └── settings/page.tsx           # Credentials, System Preferences & API Keys
```

---

### 5.2 Reusable Component Catalog

| Component Path | Functionality & UI Integration |
| :--- | :--- |
| [`src/components/video/LiveVideoPlayer.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/video/LiveVideoPlayer.tsx) | Dual-source camera feed renderer (ESP32-CAM vs Laptop Webcam), mirror toggle, FPS meter, and error fallbacks. |
| [`src/components/video/BoundingBoxOverlay.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/video/BoundingBoxOverlay.tsx) | SVG-based responsive bounding box overlay with dynamic distance tags and critical severity styling. |
| [`src/components/control/PubgMobileController.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/control/PubgMobileController.tsx) | Touch-enabled mobile teleoperation joystick with progressive vector throttling. |
| [`src/components/control/VirtualDPad.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/control/VirtualDPad.tsx) | 8-directional tactical D-Pad for precision steering and pivot turning. |
| [`src/components/maps/TacticalMap.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/maps/TacticalMap.tsx) | Leaflet GIS interactive map with CartoDB Dark Matter tiles, heading rotation, and OSRM route generation. |
| [`src/components/maps/GoogleLiveMap.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/maps/GoogleLiveMap.tsx) | Hardware-accelerated Canvas GIS tracker rendering live rover positions, heading vectors, and motion breadcrumbs. |
| [`src/components/charts/MotorSpeedGauges.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/charts/MotorSpeedGauges.tsx) | Dual circular SVG tachometers displaying real-time left/right motor PWM (0-255). |
| [`src/components/charts/BatteryGauge.tsx`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/src/components/charts/BatteryGauge.tsx) | Dynamic battery fuel gauge with voltage telemetry and color-coded state-of-charge alerts. |

---

### 5.3 Zustand State Management Layer

```typescript
// 1. System Store (Live Telemetry & Node Health)
const { telemetry, connectionStatus, deviceOnline, latencyMs } = useSystemStore();

// 2. Auth Store (Firebase User Session & RBAC)
const { user, isAuthenticated, login, logout } = useAuthStore();

// 3. Video Store (Dual-Source Camera & AI Stream)
const { cameraSource, setCameraSource, isMirrored, fps, showOverlays } = useVideoStore();

// 4. Alert Store (Auto-Brake Alarms & Toasts)
const { isAutoBrakeActive, alerts, addToast } = useAlertStore();
```

---

## 6. Backend Gateway Architecture (Express 5)

The backend gateway (`backend/`) operates on **port 5000** as the central telemetry broker, hardware orchestrator, and security proxy.

```
backend/
├── app/
│   ├── config/
│   │   ├── env.ts                   # Zod-validated environment schema
│   │   ├── cors.ts                  # Whitelisted LAN & cloud origins
│   │   └── firebaseAdmin.ts         # Firebase Admin SDK initialization
│   ├── controllers/
│   │   ├── telemetry.controller.ts  # Ingestion, latest, buffer, health
│   │   ├── control.controller.ts    # Motor, horn, light, E-stop commands
│   │   └── geofence.controller.ts   # Zone CRUD & Point-in-Polygon eval
│   ├── middleware/
│   │   ├── apiKey.middleware.ts     # X-API-Key validator for Edge MCU
│   │   ├── auth.middleware.ts       # Firebase Bearer token interceptor
│   │   └── error.middleware.ts      # RFC 7807 global error handler
│   ├── routes/
│   │   └── bot.routes.ts            # /api/bot1 REST routing
│   ├── services/
│   │   ├── deviceClient.service.ts  # HTTP client to ESP32 DevKit (:80)
│   │   ├── geofenceEngine.service.ts# Real-time Haversine & polygon engine
│   │   ├── sseBroker.service.ts     # Server-Sent Events broker
│   │   └── telemetryStore.service.ts# In-memory circular buffer (100 samples)
│   └── jobs/
│       └── queue.ts                 # BullMQ & Redis queues + TTL cleaner
└── server.ts                        # HTTP & Socket.IO server bootstrapper
```

---

### 6.2 Point-in-Polygon & Haversine Geofence Engine

The geofence engine evaluates every incoming 10Hz GPS packet against defined perimeters:
1. **Circular Zones**: Spherical distance calculated via the **Haversine formula**:
   $$d = 2R \arcsin \left( \sqrt{\sin^2\left(\frac{\Delta \text{lat}}{2}\right) + \cos(\text{lat}_1)\cos(\text{lat}_2)\sin^2\left(\frac{\Delta \text{lon}}{2}\right)} \right)$$
2. **Polygonal Zones**: Evaluated using the **Ray-Casting Algorithm (Even-Odd Rule)**:
   A semi-infinite horizontal ray is cast from $(x, y)$. If the number of edge intersections is odd, the coordinate is inside the zone.
3. **Automated Enforcement**:
   - Inside a **Restricted Zone**: Clamps vehicle motor PWM to **100 PWM max**.
   - Inside a **Quiet Zone**: Suppresses the hardware buzzer horn and rejects `/horn` actuation commands.

---

### 6.3 BullMQ + Redis Time-Series Archival Pipeline

To prevent Firestore document contention and optimize cloud write quotas:
1. Telemetry snapshots are pushed to an in-memory buffer on ingestion.
2. Every **5 seconds or 20 samples**, the batch is enqueued to BullMQ queue `telemetry-archive`.
3. Background workers commit the batch to Cloud Firestore using `firestoreAdmin.bulkWriter()`.
4. A scheduled **7-Day TTL cleaner** (`pruneOldTelemetry`) purges raw telemetry documents older than 7 days every 6 hours while retaining `/incidents` and `/events` permanently.

---

## 7. AI Perception Microservice (FastAPI + YOLOv8)

The AI Perception Microservice (`ai-service/`) runs on **port 8000** as a dedicated computer vision pipeline.

```
ai-service/
├── app/
│   ├── core/
│   │   └── config.py                # Environment configuration
│   ├── models/
│   │   └── detector.py              # YOLOv8 PyTorch model wrapper
│   ├── pipeline/
│   │   ├── depth_estimator.py       # Monocular depth trigonometry
│   │   └── stream_worker.py         # Async 30 FPS frame grabber & annotator
│   ├── services/
│   │   └── collision_guard.py       # Sub-50ms emergency E-stop dispatcher
│   ├── api/v1/
│   │   └── perception.py            # /health, /metrics, /annotated-stream, /ws
│   └── main.py                      # FastAPI lifespan application
└── requirements.txt
```

---

### 7.1 Monocular Depth Estimation & Pinhole Trigonometry

Distance to detected obstacles is estimated using the pinhole camera geometry:
$$\text{Distance (m)} = \frac{f_{\text{px}} \times H_{\text{real (m)}}}{h_{\text{bbox (px)}}}$$

Where calibrated focal length $f_{\text{px}} = 500.0\text{ px}$ (for OV2640 VGA) and class height priors:
- **Person**: $1.70\text{ m}$ | **Traffic Cone**: $0.70\text{ m}$ | **Barrier**: $0.85\text{ m}$
- **Vehicle**: $1.50\text{ m}$ | **Chair**: $0.80\text{ m}$ | **Table**: $0.75\text{ m}$

If an obstacle is detected at $\le 0.5\text{ m}$, the `collision_guard` dispatches an asynchronous HTTP E-Stop directly to the ESP32 Drive MCU in **$< 50\text{ ms}$**.

---

## 8. Firebase Cloud Architecture & Security Model

### 8.1 Cloud Firestore Collections Schema

```
Firestore Database (reckonbot)
├── /telemetry/{snapshotId}           # 10Hz Telemetry Time-Series Archives
├── /incidents/{incidentId}           # Audited Auto-Brake Alarms & Resolutions
├── /events/{eventId}                 # Immutable Chronological Mission Audit Log
├── /geofences/{zoneId}               # Operational Speed Limit & Quiet Zone Perimeters
├── /configurations/{botId}           # Safety Calibration Thresholds
├── /nodes/{nodeId}                   # Subsystem Fleet Diagnostics
└── /users/{userId}                   # Operator User Accounts & Roles
```

---

### 8.2 Composite Query Indexes

The following composite indexes are deployed in [`firebase/indexes.json`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/firebase/indexes.json):
1. `telemetry`: `botId` (ASC), `timestamp` (DESC) — Powers 23-column CSV/JSON compliance reports.
2. `incidents`: `botId` (ASC), `timestamp` (DESC) — Vehicle incident log.
3. `incidents`: `botId` (ASC), `severity` (ASC), `timestamp` (DESC) — Critical safety alarm filtering.
4. `incidents`: `botId` (ASC), `resolved` (ASC), `timestamp` (DESC) — Active unresolved incident banner.
5. `events`: `category` (ASC), `timestamp` (DESC) — Category audit stream.
6. `events`: `severity` (ASC), `timestamp` (DESC) — High-priority audit filtering.

---

### 8.3 Hardened Security Rules

Deployed in [`firebase/firestore.rules`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/firebase/firestore.rules):
- **Role Verification**: Evaluates `request.auth.token.role == 'admin'` or `request.auth.token.email == 'admin@reckonbot.com'`.
- **Privilege Escalation Protection**: Users can update their own profile `/users/{userId}`, but cannot mutate the `role` field.
- **Field Range Validations**: `/configurations` restricts `ultrasonicThresholdCm` between 5-100cm and `maxGlobalPwm` between 50-255.
- **Immutable Events**: `/events` records can be created by authenticated operators but **never modified** (`allow update: if false;`).

---

## 9. Hardware Edge Architecture & Firmware (ESP32)

### 9.1 ESP32 Drive MCU (FreeRTOS 4-Task Topology)

The master ESP32-WROOM-32 DevKit executes 4 concurrent FreeRTOS tasks:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FreeRTOS Task Topology                          │
├────────┬──────────────────────┬──────────┬───────────┬─────────────────┤
│ Task   │ Description          │ Priority │ Frequency │ Core Affinity   │
├────────┼──────────────────────┼──────────┼───────────┼─────────────────┤
│ Task 1 │ HTTP Server & Ingest │ 1 (Low)  │ Event-led │ Core 0 (Wi-Fi)  │
│ Task 2 │ Ultrasonic Sonar Scan│ 3 (High) │ 20 Hz     │ Core 1 (Sensors)│
│ Task 3 │ IR Obstacle & Battery│ 2 (Med)  │ 10 Hz     │ Core 1 (Sensors)│
│ Task 4 │ Motor PWM Controller │ 3 (High) │ Continuous│ Core 1 (Motors) │
└────────┴──────────────────────┴──────────┴───────────┴─────────────────┘
```

#### Hardware Pinout Mapping:
- **L298N H-Bridge**: `ENA -> GPIO 14`, `IN1 -> GPIO 27`, `IN2 -> GPIO 26`, `IN3 -> GPIO 25`, `IN4 -> GPIO 33`, `ENB -> GPIO 32`
- **HC-SR04 Sonar**: `TRIG -> GPIO 13`, `ECHO -> GPIO 12`
- **4x IR Sensors**: `FL -> GPIO 34`, `FR -> GPIO 35`, `RL -> GPIO 36`, `RR -> GPIO 39`
- **Active Buzzer (Quiet Zone Interlock)**: `BUZZER -> GPIO 18`
- **NEO-6M GPS**: `RX -> GPIO 16`, `TX -> GPIO 17`
- **DHT11 Climate**: `DATA -> GPIO 4`

---

### 9.2 ESP32-CAM Video Node
- **Module**: AI-Thinker ESP32-CAM with OV2640 2MP Image Sensor.
- **Resolution**: 640x480 VGA @ 30 FPS.
- **Endpoint**: Native HTTP multipart MJPEG server on `http://192.168.1.51:81/stream`.

---

## 10. Complete REST API & WebSocket Contract

### Gateway Endpoints (:5000)
| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/healthz` | None | Gateway health & uptime probe. |
| `POST`| `/api/bot1/telemetry` | `X-API-Key` | Ingests 10Hz ESP32 hardware telemetry snapshot. |
| `GET` | `/api/bot1/latest` | None | Returns the latest received telemetry packet. |
| `GET` | `/api/bot1/buffer` | None | Returns rolling in-memory buffer (50 snapshots). |
| `GET` | `/api/bot1/events` | None | Server-Sent Events (SSE) live telemetry stream. |
| `POST`| `/api/bot1/control` | Bearer Token | Dispatches motor movement commands (`forward`, `stop`, etc.). |
| `POST`| `/api/bot1/horn` | Bearer Token | Triggers vehicle horn (blocked in quiet zones). |
| `POST`| `/api/bot1/light` | Bearer Token | Actuates vehicle front headlights. |
| `GET` | `/api/bot1/geofence` | None | Returns all active geofence perimeters. |
| `POST`| `/api/bot1/geofence` | Admin Role | Updates geofence zones in memory and push to MCU. |
| `GET` | `/api/bot1/stream` | None | Reverse CORS proxy to ESP32-CAM MJPEG port 81. |

### AI Perception Endpoints (:8000)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/healthz` | Model load status, FPS, and inference latency. |
| `GET` | `/api/ai/metrics` | Live active detections count and bounding box coordinates. |
| `GET` | `/api/ai/annotated-stream` | 30 FPS multipart MJPEG stream with YOLOv8 bounding boxes. |
| `WS` | `/ws/detections` | 20Hz WebSocket structured detection JSON stream. |

---

## 11. Environment Configuration Reference

### Frontend Client (`.env.local`)
```env
NEXT_PUBLIC_APP_NAME="ReckonBot"
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000/api/bot1
NEXT_PUBLIC_WS_URL=http://localhost:5000
NEXT_PUBLIC_STREAM_URL=http://localhost:5000/api/bot1/stream

# Firebase Web Client Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=reckonbot.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=reckonbot
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=reckonbot.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=752678965069
NEXT_PUBLIC_FIREBASE_APP_ID=1:752678965069:web:...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-...
```

### Backend Gateway (`backend/.env`)
```env
PORT=5000
NODE_ENV=production
REDIS_URL=redis://localhost:6379

# Firebase Admin SDK Service Account
FIREBASE_PROJECT_ID=reckonbot
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@reckonbot.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...\n-----END PRIVATE KEY-----"

# Edge Hardware IP Addresses
DEVICE_API_KEY=reckonbot-secret-key-2026
ESP32_DRIVE_IP=192.168.1.50
ESP32_DRIVE_PORT=80
ESP32_CAM_IP=192.168.1.51
ESP32_CAM_PORT=81
AI_SERVICE_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,https://reckonbot.web.app
```

---

## 12. Local Development & Installation Guide

### 12.1 Prerequisites
- **Node.js**: `v20.x` or `v22.x LTS`
- **Python**: `v3.10+` or `v3.11+`
- **Redis**: `v7.x` (or Docker)
- **Firebase CLI**: `npm install -g firebase-tools`

---

### 12.2 Option A: Running with Docker Compose (Recommended)

Launch the entire stack (Redis, Backend Gateway, AI Microservice, Next.js Web Cockpit) with one command:

```bash
# Build and run all 4 containers in background
docker-compose up --build -d

# View running container status
docker-compose ps
```

Services will be live at:
- **Web Cockpit**: `http://localhost:3000`
- **Backend Gateway**: `http://localhost:5000`
- **AI Perception Service**: `http://localhost:8000`
- **Redis**: `localhost:6379`

---

### 12.3 Option B: Running Standalone Locally

#### 1. Start Redis
```bash
docker run -d --name reckonbot-redis -p 6379:6379 redis:7.4-alpine
```

#### 2. Start Backend Gateway
```bash
cd backend
npm install
npm run build
npm start
# Gateway listens on http://localhost:5000
```

#### 3. Start AI Perception Microservice
```bash
cd ai-service
# Activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
# AI Service listens on http://localhost:8000
```

#### 4. Start Next.js Frontend
```bash
npm install
npm run dev
# Web Cockpit listens on http://localhost:3000
```

---

## 13. Firebase Project Setup & CLI Deployment

### 1. Login and Select Project
```bash
npm install -g firebase-tools
firebase login
firebase use reckonbot
```

### 2. Deploy Cloud Firestore Rules & Composite Indexes
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 3. Deploy Fallback Database Rules
```bash
firebase deploy --only database
```

### 4. Run Automated Rules Test Suite
```bash
node scripts/validate-firebase-rules.mjs
```

---

## 14. Testing, Validation & Quality Assurance

```bash
# 1. Frontend TypeScript Validation
npx tsc --noEmit

# 2. Backend TypeScript Validation
npm --prefix backend run typecheck

# 3. Next.js Production Bundle Build
npm run build

# 4. Backend Production Build
npm --prefix backend run build

# 5. Firebase Rules Regression Test
node scripts/validate-firebase-rules.mjs
```

---

## 15. Security Threat Modeling & Countermeasures

| Threat Vector | Target Layer | Implemented Defense |
| :--- | :--- | :--- |
| **Telemetry Ingestion Spoofing** | Gateway `/telemetry` | Strict `X-API-Key` pre-shared key check in middleware. |
| **Rogue Driving / Hijacking** | Gateway `/control` | Firebase ID Token verification (`authAdmin.verifyIdToken`) + Admin RBAC. |
| **Camera Feed Snooping** | ESP32-CAM Port 81 | Port 81 firewalled to LAN; proxied through authenticated gateway. |
| **Motor Overrun Failure** | Edge Drive MCU | Hardware ultrasonic sonar interrupt immediately cuts PWM to 0 ($<20\text{cm}$). |
| **Privilege Escalation** | Cloud Firestore | `firestore.rules` blocks users from modifying the `role` field in `/users/{uid}`. |

---

## 16. Error Handling & Troubleshooting Guide

| Symptom | Probable Cause | Corrective Action |
| :--- | :--- | :--- |
| **"Video Feed Signal Offline"** | ESP32-CAM not powered or on different Wi-Fi subnet. | Click **Retry Stream Connection** or switch to **Laptop Webcam** in HUD. Check `ESP32_CAM_IP` in `.env`. |
| **"Hardware Gateway Offline"** | Express server not running on port 5000. | Run `npm run backend` or check Docker status (`docker-compose ps`). |
| **"Horn Blocked in Quiet Zone"** | Vehicle GPS is inside a quiet geofence perimeter. | Expected safety behavior. Move vehicle outside quiet zone to sound horn. |
| **"Camera Permission Denied"** | Browser blocked laptop webcam access. | Click the camera icon in browser URL bar and select **Allow**, then click **Retry Webcam**. |

---

## 17. Project Folder Structure

```
ReckonBot/
├── .github/                         # GitHub Actions CI/CD workflows
├── ai-service/                      # FastAPI YOLOv8 Perception Microservice
│   ├── app/                         # Core vision models, depth estimator, collision guard
│   └── requirements.txt             # PyTorch, Ultralytics, OpenCV, FastAPI dependencies
├── backend/                         # Express 5 Gateway & Broker Tier
│   ├── app/
│   │   ├── config/                  # CORS, env, Firebase Admin SDK
│   │   ├── controllers/             # Telemetry, Control, Geofence controllers
│   │   ├── jobs/                    # BullMQ queues, workers & 7-day TTL pruner
│   │   ├── middleware/              # Auth, API Key, Error handling
│   │   ├── routes/                  # REST API route definitions
│   │   ├── services/                # DeviceClient, GeofenceEngine, TelemetryStore
│   │   └── utils/                   # Logger, Haversine, Exceptions
│   ├── server.ts                    # Express & Socket.IO bootstrapper
│   └── package.json                 # Backend dependencies
├── Docs/                            # Architecture & Technical Documentation
├── firebase/                        # Firebase Security Rules & Indexes
│   ├── firestore.rules              # Cloud Firestore least-privilege security rules
│   ├── indexes.json                 # Composite query indexes
│   ├── storage.rules                # Cloud Storage security rules
│   └── database.rules.json          # Realtime Database fallback rules
├── firmware/                        # Arduino / C++ Embedded Source Code
│   ├── esp32_drive_controller/      # FreeRTOS 4-Task Motor & Sensor Firmware
│   └── esp32_cam_mjpeg/             # OV2640 Video Streaming Firmware
├── infrastructure/docker/           # Production Dockerfiles (Frontend, Backend, AI)
├── scripts/                         # Verification & validation test scripts
├── src/                             # Next.js 15 Web Cockpit
│   ├── app/                         # App Router pages ((public) & (admin))
│   ├── components/                  # UI Components (Control, Video, Maps, Charts, Alerts)
│   ├── hooks/                       # useAdminAuth, useTelemetry, useKeyboardControls
│   ├── lib/                         # Firebase client SDK initialization
│   ├── services/                    # firestoreService, telemetryClient
│   ├── shared/                      # Shared domain schemas (Zod) & TypeScript types
│   └── store/                       # Zustand stores (useSystemStore, useAuthStore, etc.)
├── docker-compose.yml               # Multi-container orchestration
├── firebase.json                    # Firebase hosting, rules & emulator config
└── package.json                     # Root Next.js application dependencies
```

---

## 18. Roadmap & Future Enhancements

- [ ] **WebRTC SFU Gateway**: Transition from HTTP MJPEG to native WebRTC (H.264) for $< 50\text{ ms}$ ultra-low video latency.
- [ ] **2D LiDAR SLAM Navigation**: Integrate RPLiDAR A1M8 mapping with ROS2 occupancy grid visualization.
- [ ] **Multi-Bot Fleet Management**: Dynamic fleet scaling supporting simultaneous teleoperation of 10+ rovers.
- [ ] **Edge TensorRT Acceleration**: Export YOLOv8 models to NVIDIA Jetson Orin Nano TensorRT engines.

---

## 19. License & Project Credits

This project is licensed under the **MIT License** — see the [LICENSE](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/LICENSE) file for details.

Developed with ❤️ by the **ReckonBot Robotics & Full-Stack Engineering Team (2026)**.
