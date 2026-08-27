# Master Task-Based Work Plan — Building ReckonBot V2X From Scratch

## 1. Executive Summary

This master work plan defines the complete, phase-by-phase development lifecycle for implementing the **ReckonBot V2X (GeoPace Edition)** platform from scratch. The plan establishes a dependency-aware critical path across embedded C++ firmware (ESP32 dual-node), Python AI perception microservice (FastAPI + YOLOv8 + ONNX), Node.js backend gateway (Express 5 + BullMQ + Socket.IO), Next.js 15 App Router web command cockpit (React 19 + Tailwind CSS 4), Firebase persistence, and containerized deployment infrastructure.

---

## 2. Complete Monorepo Folder & File Target Structure

```text
ReckonBot/
│
├── Docs/                                       # System Architecture & Design Specifications
│   ├── 01_Project_Overview.md
│   ├── 02_Features_and_Functionality.md
│   ├── 03_Project_Structure.md
│   ├── 04_Tech_Stack.md
│   ├── 05_System_Architecture.md
│   ├── 06_Hardware_Architecture.md
│   ├── 07_ESP32_Firmware.md
│   ├── 08_ESP32_CAM.md
│   ├── 09_Sensors_and_Motor_Control.md
│   ├── 10_AI_Architecture.md
│   ├── 11_AI_Agent_Workflows.md
│   ├── 12_AI_Data_Collection_and_Preprocessing.md
│   ├── 13_AI_Model_Training_and_FineTuning.md
│   ├── 14_AI_Ethics_and_Governance.md
│   ├── 15_Backend_Architecture.md
│   ├── 16_API_Contract.md
│   ├── 17_WebSocket_and_Device_Communication.md
│   ├── 18_Database_Architecture.md
│   ├── 19_Authentication_and_Authorization.md
│   ├── 20_Security.md
│   ├── 21_Frontend_Architecture.md
│   ├── 22_UI_UX_Guidelines.md
│   ├── 23_State_Management.md
│   ├── 24_Styling.md
│   ├── 25_User_Journey_Flows.md
│   ├── 26_Testing_and_Validation.md
│   ├── 27_Model_Drift_and_AI_Monitoring.md
│   ├── 28_Deployment.md
│   ├── 29_Monitoring_and_Logging.md
│   ├── WORK_PLAN.md
│   └── Pages/
│       ├── Pages.md
│       ├── 01_Public_Pages_Spec.md
│       ├── 02_Operator_Pages_Spec.md
│       ├── 03_Supervisor_Pages_Spec.md
│       ├── 04_Admin_Pages_Spec.md
│       └── 05_Superadmin_Utility_Pages_Spec.md
│
├── backend/                                    # Node.js Express 5 Gateway & Broker
│   ├── app/
│   │   ├── config/ (env.ts, firebase.ts, redis.ts, cors.ts)
│   │   ├── controllers/ (telemetry, control, stream, geofence, alerts, auth)
│   │   ├── jobs/ (queues.ts, telemetryArchive.worker.ts, alertDigest.worker.ts, reportGenerator.worker.ts)
│   │   ├── middleware/ (auth, rbac, apiKey, validation, rateLimit, error)
│   │   ├── routes/ (telemetry, control, stream, geofence, alerts, auth, health)
│   │   ├── services/ (telemetryStore, sseBroker, streamProxy, deviceClient, geofence, auditLogger, firebase)
│   │   ├── sockets/ (socketServer.ts, connectionManager.ts, handlers/)
│   │   └── utils/ (logger.ts, haversine.ts, exceptions.ts)
│   ├── server.ts
│   ├── Dockerfile
│   ├── tsconfig.json
│   └── package.json
│
├── ai-service/                                 # Python FastAPI AI Microservice
│   ├── app/
│   │   ├── api/ (routes/inference.py, stream_consumer.py, calibration.py, health.py, dependencies.py)
│   │   ├── core/ (config.py, logging.py, events.py)
│   │   ├── models/ (yolo_loader.py, onnx_runtime.py, model_registry.py)
│   │   ├── pipeline/ (image_decoder.py, preprocessor.py, detector.py, postprocessor.py, depth_estimator.py)
│   │   ├── schemas/ (detection.py, inference.py, telemetry.py)
│   │   ├── services/ (stream_service.py, collision_guard.py, emergency_dispatcher.py, annotation_service.py)
│   │   └── main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── src/                                        # Next.js 15 App Router Frontend
│   ├── app/
│   │   ├── layout.tsx, page.tsx, providers.tsx, middleware.ts, next-env.d.ts
│   │   ├── admin/page.tsx
│   │   ├── auth/ (login/page.tsx, reset/page.tsx)
│   │   ├── dashboard/page.tsx
│   │   ├── operator/page.tsx
│   │   ├── superadmin/page.tsx
│   │   └── supervisor/page.tsx
│   ├── assets/ (brand/logo.svg, audio/alert-beep.mp3, emergency-stop.mp3)
│   ├── components/ (alerts/, auth/, charts/, control/, forms/, layouts/, maps/, tables/, video/, ui/)
│   ├── features/ (auth/, booking/, cockpit/, home/, monitoring/, reports/)
│   ├── hooks/ (useTelemetry, useKeyboardControls, useVideoStream, useGeofence, useSocket, useAuth)
│   ├── lib/ (axios.ts, constants.ts, firebase.ts, logger.ts, utils.ts, websocket.ts)
│   ├── services/ (ai.service, auth.service, relay.service, report.service, socket.service, telemetry.service)
│   ├── shared/ (types/, schemas/)
│   ├── store/ (systemStore, alertStore, authStore, energyStore, geofenceStore)
│   ├── styles/ (animations.css, base.css, globals.css, utilities.css, variables.css)
│   └── utils/ (haversine.ts, formatters.ts, geometry.ts)
│
├── firmware/                                   # ESP32 C++ PlatformIO Code
│   ├── include/ (pins.h, config.h, protocol.h)
│   ├── lib/ (buzzer_fsm/, gps_geofence/, lcd_display/, motor_driver/, sensors/, telemetry/)
│   ├── src/
│   │   ├── main.cpp
│   │   ├── communication/
│   │   ├── power_management/
│   │   ├── relay/
│   │   ├── sensors/
│   │   └── telemetry/
│   ├── test/
│   └── platformio.ini
│
├── firebase/                                   # Cloud Firebase Configurations
│   ├── .firebaserc, firebase.json, firestore.rules, indexes.json, storage.rules
│
├── models/                                     # Machine Learning Weights & Calibration
│   ├── anomaly_detection/, battery_health/, checkpoints/, yolov8_obstacle/, yolov8_person/, onnx/, metadata/
│
├── infrastructure/                             # DevOps & Deployment Manifests
│   ├── docker/, github-actions/, helm/, k8s/, terraform/
│
├── public/                                     # Static public assets
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

---

## 3. Development Phases & Implementation Sequence

```text
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                           PHASE 0: Foundation, Tooling & Contracts                        │
│            Monorepo Setup • Shared Types & Schemas • Docker Compose Base • CI/CD          │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
┌───────────────────────────────────────────┐     ┌───────────────────────────────────────────┐
│   PHASE 1: Embedded Firmware Subsystem    │     │      PHASE 2: AI Perception Service       │
│  ESP32 DevKit FreeRTOS Kinematics & GPS   │     │  YOLOv8 Object Detection & Monocular Depth│
│  ESP32-CAM Port 81 MJPEG Video Streamer   │     │  FastAPI Stream Ingestion & Collision Stop│
└────────────────────┬──────────────────────┘     └─────────────────────┬─────────────────────┘
                     │                                                  │
                     └────────────────────────┬─────────────────────────┘
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                       PHASE 3: Backend Gateway & Telemetry Broker                         │
│    Express 5 Server • In-Memory TelemetryStore • MJPEG Stream Proxy • SSE / Socket.IO     │
│    BullMQ Background Workers • Firebase Admin SDK • RBAC Middleware & Security            │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                    PHASE 4: Next.js 15 Web Command Cockpit (App Router)                   │
│    Tailwind CSS 4 Design Tokens • Zustand State Stores • Teleoperation Cockpit (D-Pad)    │
│    Live Video Canvas + AI Overlays • Dual Motor Speed Gauges • Role-Based App Routing     │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                  PHASE 5: Firebase Cloud Layer & Asynchronous Reporting                   │
│   Firestore Security Rules • Composite Indexing • PDF/CSV Telemetry Audit Exporters       │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                 PHASE 6: Hardware-in-the-Loop (HIL) & Integration Testing                 │
│  GPS Geofence Throttle Tests • Ultrasonic Auto-Brake Verification • Latency Benchmarking  │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                   PHASE 7: Infrastructure, Containerization & Production                  │
│    Multi-Stage Dockerfiles • Kubernetes / Helm Charts • Nginx Reverse Proxy • Rollout     │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Phase-by-Phase Task Breakdown

### Phase 0: Workspace Foundation, Shared Contracts & Tooling
*Objective: Set up the monorepo root, package manager, TypeScript configuration, shared schema contracts, and developer tooling.*

- [ ] **Task 0.1: Root Monorepo Initialization**
  - Initialize root `package.json` with npm workspaces (`backend`, `src`).
  - Configure root `tsconfig.json` with path aliases (`@shared/*`, `@lib/*`, `@components/*`).
  - Set up `.editorconfig`, `.gitignore`, and `.env.example`.
- [ ] **Task 0.2: Shared Domain Types & Validation Schemas (`src/shared/`)**
  - Implement `shared/types/telemetry.types.ts` (GPS coordinates, speed, PWM, ultrasonic cm, IR flags, DHT readings, battery voltage, GPS fix).
  - Implement `shared/types/control.types.ts` (Directional verbs: `FORWARD`, `BACKWARD`, `LEFT`, `RIGHT`, `STOP`, `HORN_TRIGGER`).
  - Implement `shared/types/geofence.types.ts` (GeoZone definitions, circle center, polygon vertices, radius, speed limit PWM, quiet zone flags).
  - Implement `shared/types/detection.types.ts` (YOLOv8 bounding boxes, labels, confidence, estimated monocular distance).
  - Implement `shared/schemas/control.schema.ts`, `geofence.schema.ts`, `telemetry.schema.ts` using **Zod**.
- [ ] **Task 0.3: Local Container Orchestration Setup**
  - Draft root `docker-compose.yml` with services: `backend`, `ai-service`, `frontend`, `redis`, and `nginx`.
  - Configure `nginx.conf` for reverse proxying traffic:
    - `/` $\rightarrow$ Next.js Frontend (Port 3000)
    - `/api/` $\rightarrow$ Express Backend Gateway (Port 5000)
    - `/ai/` $\rightarrow$ FastAPI AI Microservice (Port 8000)

---

### Phase 1: Embedded Firmware Subsystem (`firmware/`)
*Objective: Implement the dual-node C++ firmware for the ESP32 DevKit (Drive Controller) and ESP32-CAM (Vision Node) using PlatformIO and FreeRTOS.*

- [ ] **Task 1.1: PlatformIO Project Configuration (`firmware/platformio.ini`)**
  - Define `[env:esp32_drive]` (Board: `esp32dev`, Framework: `arduino`, lib_deps: `TinyGPSPlus`, `LiquidCrystal_I2C`, `DHT sensor library`).
  - Define `[env:esp32_cam]` (Board: `esp32cam`, Framework: `arduino`, build_flags: `-DBOARD_HAS_PSRAM -mfix-esp32-psram-cache-issue`).
- [ ] **Task 1.2: Global Headers & Pin Mapping (`firmware/include/`)**
  - Implement `pins.h`: L298N motor pins (`ENA=14`, `IN1=27`, `IN2=26`, `IN3=25`, `IN4=33`, `ENB=32`), GPS (`RX=16`, `TX=17`), Ultrasonic (`TRIG=5`, `ECHO=18`), IR pins (`34, 35, 36, 39`), Buzzer (`19`), I2C (`SDA=21`, `SCL=22`).
  - Implement `config.h`: Default Wi-Fi credentials, backend server host IP, default geofence coordinates.
  - Implement `protocol.h`: Telemetry JSON payload templates and command verbs.
- [ ] **Task 1.3: Hardware Driver Libraries (`firmware/lib/`)**
  - `motor_driver/`: LEDC PWM setup (Channels 0 & 1, 1000 Hz, 8-bit resolution), directional H-Bridge logic (Forward, Reverse, Left Pivot, Right Pivot, Stop).
  - `gps_geofence/`: TinyGPSPlus NMEA parser over `Serial2`, Haversine geodesic distance calculation function.
  - `sensors/`:
    - `ultrasonic.cpp`: 10µs trigger pulse generator and microsecond echo duration reader with distance conversion ($\text{cm} = \frac{\mu\text{s}}{58.2}$).
    - `ir_proximity.cpp`: 4-channel digital read sampler.
    - `dht_sensor.cpp`: Temperature and humidity acquisition.
  - `buzzer_fsm/`: Non-blocking state machine supporting tone patterns (Zone Entry: 2 long beeps; Zone Exit: 1 long beep; Blocked Horn: 3 rapid beeps; Warning: continuous pulse).
  - `lcd_display/`: PCF8574 I2C 16×2 LCD screen status renderer.
- [ ] **Task 1.4: Drive Controller FreeRTOS Task Scheduler (`firmware/src/drive_controller/`)**
  - Task 1: `DriveTask` (20 Hz) — Applies speed throttling (Full 255 $\rightarrow$ Restricted 100 PWM) and cuts PWM to 0 if ultrasonic distance $< 20\text{ cm}$.
  - Task 2: `GPSTask` (5 Hz) — Reads UART2 NMEA sentences, evaluates geofence zone boundary, and updates zone state.
  - Task 3: `SensorTask` (20 Hz) — Samples ultrasonic and IR sensors.
  - Task 4: `TelemetryTask` (2 Hz) — Bundles telemetry JSON and dispatches `POST /api/bot1/telemetry` to the backend.
  - Task 5: `WebServerTask` — Hosts local embedded HTTP server on Port 80 for emergency fallback control (`/status`, `/control`, `/horn`).
- [ ] **Task 1.5: Dedicated Vision Node Firmware (`firmware/src/vision_node/`)**
  - Implement `camera_driver.cpp`: Configure OV2640 camera registers, enable 4MB external PSRAM, set frame format to `PIXFORMAT_JPEG` and frame size to `FRAMESIZE_VGA` (640×480).
  - Implement `mjpeg_streamer.cpp`: Multi-client HTTP MJPEG server listening on Port 81 (`/stream`), streaming `multipart/x-mixed-replace; boundary=123456789000000000000987654321`.

---

### Phase 2: AI Perception & Computer Vision Microservice (`ai-service/`)
*Objective: Build the high-performance Python FastAPI computer vision microservice for real-time YOLOv8 object detection, monocular depth estimation, and instant emergency stop triggering.*

- [ ] **Task 2.1: Python Service Core Setup (`ai-service/app/core/`)**
  - Create `requirements.txt` (`fastapi`, `uvicorn[standard]`, `ultralytics`, `opencv-python-headless`, `onnxruntime-gpu`, `pydantic-settings`, `httpx`).
  - Implement `config.py` with Pydantic `BaseSettings` (Model paths, Confidence threshold $\ge 0.50$, Critical braking distance $\le 0.5\text{m}$, ESP32 drive MCU IP).
  - Implement `logging.py` for structured JSON output.
- [ ] **Task 2.2: Neural Network Model Loaders (`ai-service/app/models/`)**
  - Implement `yolo_loader.py`: Loads YOLOv8 weights (`yolov8n_obstacle.pt`, `yolov8n_person.pt`).
  - Implement `onnx_runtime.py`: Accelerated inference provider running `.onnx` models on CUDA / TensorRT / CPU.
  - Implement `model_registry.py`: Dynamic model version switcher.
- [ ] **Task 2.3: Computer Vision & Detection Pipeline (`ai-service/app/pipeline/`)**
  - `image_decoder.py`: Decodes raw MJPEG byte streams into OpenCV BGR arrays.
  - `preprocessor.py`: Letterbox image resizing (640×480 $\rightarrow$ 640×640) and tensor normalization.
  - `detector.py`: Executes forward pass to detect target classes (`person`, `traffic_cone`, `barrier`, `vehicle`).
  - `postprocessor.py`: Applies Non-Maximum Suppression (NMS) and confidence filtering.
  - `depth_estimator.py`: Monocular geometric depth estimation calculating real-world distance ($d = \frac{f \cdot H}{h}$) using camera intrinsics and ground plane trigonometry.
- [ ] **Task 2.4: Safety Services & Emergency Auto-Braking (`ai-service/app/services/`)**
  - `stream_service.py`: Background worker consuming stream frames continuously.
  - `collision_guard.py`: Evaluates detected bounding boxes and calculated distances; if any obstacle/person distance $< 0.5\text{m}$, instantly triggers emergency stop.
  - `emergency_dispatcher.py`: Dispatches asynchronous `POST /control?cmd=stop` directly to the ESP32 DevKit IP in $<50\text{ms}$.
  - `annotation_service.py`: Draws color-coded bounding boxes, class labels, and distance tags onto live video frames.
- [ ] **Task 2.5: REST & WebSocket Endpoints (`ai-service/app/api/`)**
  - `POST /api/ai/inference`: Single-frame inference endpoint.
  - `GET /api/ai/stream`: Live annotated MJPEG video stream with bounding box overlays.
  - `GET /healthz`: Returns GPU memory usage, FPS rate, and model inference latency in milliseconds.

---

### Phase 3: Backend Gateway & Telemetry Broker (`backend/`)
*Objective: Implement the TypeScript / Express 5 backend server for high-throughput telemetry ingestion, stream proxying, Socket.IO distribution, BullMQ background jobs, and RBAC auth.*

- [ ] **Task 3.1: Server Bootstrap & Configuration (`backend/app/config/`)**
  - Implement `env.ts` with Zod schema validating environment variables (`PORT`, `REDIS_URL`, `FIREBASE_PROJECT_ID`, `DEVICE_API_KEY`).
  - Implement `firebase.ts` initializing Firebase Admin SDK.
  - Implement `redis.ts` establishing Redis connection pool.
  - Implement `cors.ts` with whitelisted origins and MJPEG stream streaming headers.
- [ ] **Task 3.2: In-Memory Telemetry Store & Distribution Services (`backend/app/services/`)**
  - Implement `telemetryStore.service.ts`: Thread-safe singleton storing the latest vehicle telemetry snapshot and maintaining a rolling 50-sample circular buffer.
  - Implement `sseBroker.service.ts`: Server-Sent Events subscriber manager broadcasting telemetry on `/api/bot1/events`.
  - Implement `streamProxy.service.ts`: Consumes the ESP32-CAM Port 81 MJPEG feed and relays it as a chunked multipart response on `/api/bot1/stream` with CORS headers.
  - Implement `deviceClient.service.ts`: Axios client dispatching directional commands to ESP32 DevKit.
  - Implement `geofence.service.ts`: Server-side Haversine validation and zone boundary evaluation.
  - Implement `auditLogger.service.ts`: Persists safety incidents and auto-braking events to Cloud Firestore.
- [ ] **Task 3.3: Middleware Pipeline (`backend/app/middleware/`)**
  - `auth.middleware.ts`: Decodes and verifies Firebase Auth ID tokens.
  - `rbac.middleware.ts`: Validates role permissions (`Superadmin`, `Admin`, `Supervisor`, `Operator`).
  - `apiKey.middleware.ts`: Validates `X-API-Key` on edge MCU telemetry endpoints.
  - `rateLimit.middleware.ts`: Redis-backed IP rate limiter for teleoperation endpoints.
  - `error.middleware.ts`: Global RFC 7807 problem details error handler.
- [ ] **Task 3.4: REST API Controllers & Routes (`backend/app/routes/`)**
  - `POST /api/bot1/telemetry`: Ingests 500ms telemetry payloads from ESP32 DevKit.
  - `GET /api/bot1/events`: SSE stream delivering real-time telemetry updates.
  - `POST /api/bot1/control`: Validates operator commands and dispatches drive actions to MCU.
  - `POST /api/bot1/horn`: Horn actuation endpoint (evaluates zone state and rejects if inside quiet zone).
  - `GET /api/bot1/stream`: Proxied MJPEG camera feed.
  - `GET/POST /api/bot1/geofence`: CRUD for geofence perimeters.
  - `GET /api/bot1/alerts`: Queries historical safety incidents.
- [ ] **Task 3.5: Socket.IO WebSocket Gateway (`backend/app/sockets/`)**
  - `socketServer.ts`: Initializes Socket.IO with Redis adapter.
  - `telemetry.socket.ts`: 10Hz live telemetry emitter room (`bot:telemetry`).
  - `control.socket.ts`: Ultra-low-latency bidirectional control joystick listener.
- [ ] **Task 3.6: BullMQ Background Workers (`backend/app/jobs/`)**
  - `telemetryArchive.worker.ts`: Batches raw telemetry into Firestore time-series collections.
  - `alertDigest.worker.ts`: Sends incident summaries to supervisor channels.
  - `reportGenerator.worker.ts`: Asynchronously compiles PDF/CSV telemetry audit reports.

---

### Phase 4: Next.js 15 Web Command Cockpit (`src/`)
*Objective: Build the responsive, role-gated web dashboard using Next.js 15 App Router, React 19, Tailwind CSS 4, Lucide icons, and Zustand.*

- [ ] **Task 4.1: Design Tokens, Typography & Layout Shell (`src/styles/` & `src/components/layouts/`)**
  - Configure `src/styles/globals.css` with Tailwind CSS 4 theme tokens, color palette, dark mode variables, and animations.
  - Implement `HeaderBar.tsx` (Connection status indicator, robot selector, current geofence status badge, user menu).
  - Implement `SidebarNav.tsx` (Role-aware collapsible navigation sidebar).
  - Implement `PageWrapper.tsx` and `Footer.tsx`.
- [ ] **Task 4.2: Global State Management (`src/store/`)**
  - Implement `systemStore.ts` (10Hz telemetry state, motor speed, sensor values, connection status).
  - Implement `alertStore.ts` (Active safety alarms, auto-brake notifications, rolling toast queue).
  - Implement `authStore.ts` (Firebase user object, JWT token, custom claims role).
  - Implement `geofenceStore.ts` (Loaded geofence zones, distance-to-zone metric, active zone status).
  - Implement `videoStore.ts` (FPS, resolution, AI detection overlays toggle).
- [ ] **Task 4.3: Custom React Hooks (`src/hooks/`)**
  - `useTelemetry.ts`: Ingests SSE `/api/bot1/events` or Socket.IO telemetry and syncs with `systemStore`.
  - `useKeyboardControls.ts`: Listens for keydown/keyup events (`W`,`A`,`S`,`D`,`Space`,`H`) and dispatches drive actions.
  - `useVideoStream.ts`: Manages MJPEG video stream lifecycle and auto-reconnect logic.
  - `useGeofence.ts`: Client-side Haversine distance calculator and zone state evaluator.
  - `useAuth.ts`: Firebase Auth session listener and role claims guard.
- [ ] **Task 4.4: Presentation & UI Components (`src/components/`)**
  - `components/alerts/StatusBanner.tsx`: Color-coded banner (NORMAL, RESTRICTED ZONE, EMERGENCY BRAKE, NO GPS FIX).
  - `components/charts/MotorSpeedGauges.tsx`: Dual animated radial SVG gauges for Left and Right motor PWM.
  - `components/charts/GeofenceProximityBar.tsx`: Linear distance-to-zone progress bar.
  - `components/charts/BatteryGauge.tsx`: 3S Li-ion battery voltage and state-of-charge percentage.
  - `components/control/VirtualDPad.tsx`: Touch 8-way directional joystick with diagonal and pivot support.
  - `components/control/EmergencyStopButton.tsx`: Large pulsing red emergency stop button.
  - `components/control/HornTriggerButton.tsx`: Push-to-talk horn button with quiet-zone suppression indicator.
  - `components/video/LiveVideoPlayer.tsx`: Canvas / Image player rendering the proxied MJPEG stream.
  - `components/video/BoundingBoxOverlay.tsx`: SVG/Canvas layer rendering YOLOv8 bounding boxes and depth tags.
  - `components/maps/LiveGeofenceMap.tsx`: Leaflet / MapLibre map displaying vehicle GPS coordinates and geofence rings.
  - `components/tables/TelemetryLogTable.tsx` & `IncidentAuditTable.tsx`.
- [ ] **Task 4.5: Next.js App Router Pages (`src/app/`)**
  - `app/layout.tsx` & `app/providers.tsx`: Root layout with Theme, QueryClient, Auth, and Toast providers.
  - `app/middleware.ts`: Edge middleware enforcing role-based access control (RBAC).
  - `app/page.tsx`: Public landing page and interactive system demo.
  - `app/auth/login/page.tsx` & `app/auth/reset/page.tsx`: Authentication flows.
  - `app/dashboard/page.tsx`: Live operator HUD with motor speed gauges, geofence meter, and sensor grid.
  - `app/operator/page.tsx`: Dedicated teleoperation cockpit (Virtual D-Pad, live camera with AI overlays).
  - `app/supervisor/page.tsx`: Safety incident audit timeline and PDF report exporter.
  - `app/admin/page.tsx`: Interactive geofence perimeter editor and speed limit calibrator.
  - `app/superadmin/page.tsx`: Multi-robot fleet fleet manager, node health diagnostics, and OTA manager.

---

### Phase 5: Firebase Cloud Layer & Asynchronous Reporting (`firebase/`)
*Objective: Deploy Cloud Firestore security policies, composite query indexes, and background reporting workers.*

- [ ] **Task 5.1: Cloud Firestore Security Rules (`firebase/firestore.rules`)**
  - Configure granular RBAC policies: Operators read telemetry; Supervisors read incident logs; Admins write geofence configs; Superadmins manage fleet documents.
- [ ] **Task 5.2: Composite Indexing Configuration (`firebase/indexes.json`)**
  - Define composite indexes for querying telemetry logs by `botId` + `timestamp` and incident logs by `botId` + `severity` + `timestamp`.
- [ ] **Task 5.3: Asynchronous PDF/CSV Report Generation**
  - Integrate PDFKit / Puppeteer into `backend/app/jobs/workers/reportGenerator.worker.ts` to render branded compliance audit reports.

---

### Phase 6: Hardware-in-the-Loop (HIL) & Integration Testing
*Objective: Validate end-to-end telemetry pipelines, geofencing speed throttling, obstacle auto-braking, and teleoperation latency.*

- [ ] **Task 6.1: Firmware Unit & Hardware Tests (`firmware/test/`)**
  - Test PWM frequency and duty cycle output on oscilloscope / logic analyzer.
  - Test TinyGPSPlus NMEA sentence parsing over mock serial generator.
  - Test HC-SR04 ultrasonic echo timing and cutoff latency ($<15\text{ms}$).
- [ ] **Task 6.2: AI Vision Inference Benchmarks (`ai-service/tests/`)**
  - Benchmark YOLOv8 frame rate ($\ge 25\text{ FPS}$ on GPU / $\ge 12\text{ FPS}$ on CPU).
  - Test monocular depth calculation accuracy against measured ground truth ($0.5\text{m} - 5.0\text{m}$).
  - Test emergency stop trigger latency from hazard detection to HTTP dispatch ($<50\text{ms}$).
- [ ] **Task 6.3: Backend & Web Integration Tests**
  - Test SSE `/api/bot1/events` under simulated 10Hz telemetry load.
  - Test MJPEG stream proxy under multiple concurrent browser client connections.
  - Test Virtual D-Pad teleoperation round-trip latency ($<100\text{ms}$).

---

### Phase 7: Infrastructure, Containerization & Production Deployment (`infrastructure/`)
*Objective: Build production container images, Kubernetes manifests, Helm charts, and CI/CD pipelines.*

- [ ] **Task 7.1: Multi-Stage Production Dockerfiles (`infrastructure/docker/`)**
  - `backend.Dockerfile`: Multi-stage Node.js build with pruned production dependencies.
  - `ai-service.Dockerfile`: PyTorch / CUDA runtime with optimized ONNX wheels.
  - `frontend.Dockerfile`: Next.js standalone production build.
  - `nginx.Dockerfile`: Reverse proxy with gzip compression and CORS headers.
- [ ] **Task 7.2: Kubernetes Manifests & Helm Charts (`infrastructure/k8s/` & `infrastructure/helm/`)**
  - Implement Deployment, Service, and Ingress manifests for `backend`, `ai-service`, and `frontend`.
  - Package as a standardized Helm chart (`reckonbot/`).
- [ ] **Task 7.3: GitHub Actions CI/CD Pipeline (`infrastructure/github-actions/`)**
  - `lint-and-test.yml`: Runs TypeScript typechecks, Python Pytest, and PlatformIO compilation on every commit.
  - `build-containers.yml`: Builds and pushes multi-arch Docker images to registry.
  - `deploy-prod.yml`: Deploys to Kubernetes staging/production clusters.

---

## 5. Dependency Matrix & Prerequisites

| Subsystem | Upstream Prerequisites | Downstream Dependents |
| :--- | :--- | :--- |
| **0. Foundation & Schemas** | Node.js, TypeScript, Zod | All subsystems (Firmware, AI, Backend, Frontend) |
| **1. Embedded Firmware** | PlatformIO, Arduino Core, Physical Hardware / ESP32 | Backend Gateway (telemetry provider & command actuator) |
| **2. AI Perception Service** | Python 3.11, CUDA/PyTorch, ESP32-CAM MJPEG stream | Backend Gateway, Operator Web Cockpit (live video overlays) |
| **3. Backend Gateway** | Redis, Firebase Admin SDK, Firmware REST APIs | Next.js Frontend (WebSocket/SSE consumer & API client) |
| **4. Next.js Web Cockpit** | Backend REST & WebSocket APIs, AI Stream Proxy | Human Operators, Supervisors & Fleet Administrators |
| **5. Firebase Persistence** | Cloud Firebase Project, Service Account Key | Backend Archive Workers, Next.js Auth Middleware |
| **6. Testing & Validation** | Full Stack (Firmware + AI + Backend + Frontend) | Production Deployment & Fleet Rollout |
| **7. Infrastructure & IaC** | Docker, Kubernetes Cluster, Cloud Provider | Production Hosting & Fleet Scaling |

---

## 6. Recommended Development Order & Milestones

```text
Milestone 1: Foundation & Shared Contracts (Days 1–3)
├── Setup Monorepo, TSConfig, Zod Schemas & Docker Base
└── Deliverable: Validated shared types and local Docker Compose network

Milestone 2: Firmware & Embedded Drivers (Days 4–9)
├── Implement ESP32 DevKit Kinematics, TinyGPSPlus & Sensors
├── Implement ESP32-CAM Port 81 MJPEG Video Streamer
└── Deliverable: Dual-node hardware streaming video & responding to REST commands

Milestone 3: AI Perception & Collision Guard (Days 10–14)
├── Implement FastAPI YOLOv8 Detector & Monocular Depth Trigonometry
├── Integrate Stream Consumer & Emergency Brake Dispatcher
└── Deliverable: Sub-50ms visual emergency braking microservice

Milestone 4: Backend Gateway & Telemetry Broker (Days 15–20)
├── Implement Express 5 Gateway, In-Memory TelemetryStore & Stream Proxy
├── Implement SSE / Socket.IO 10Hz Streaming & BullMQ Background Workers
└── Deliverable: End-to-end low-latency telemetry & command routing broker

Milestone 5: Next.js 15 Web Command Cockpit (Days 21–28)
├── Implement Tailwind 4 Layout Shell, Header & Sidebar
├── Implement Live Telemetry HUD, Dual Motor Radial Gauges & Geofence Bar
├── Implement Operator Cockpit (Virtual D-Pad, Horn, Live Camera + AI Overlays)
├── Implement Supervisor, Admin & Superadmin Views
└── Deliverable: Fully functional, role-gated web dashboard

Milestone 6: Cloud Layer & Comprehensive Testing (Days 29–34)
├── Deploy Firestore Security Rules & BullMQ PDF Report Workers
├── Conduct Hardware-in-the-Loop (HIL) Tests & Latency Benchmarks
└── Deliverable: Verified full-stack telemetry, geofencing & teleoperation

Milestone 7: Containerization & Cloud Deployment (Days 35–40)
├── Finalize Multi-Stage Dockerfiles, K8s Manifests & Helm Charts
├── Setup GitHub Actions CI/CD Automated Pipelines
└── Deliverable: Production-ready containerized deployment
```

---

## 7. Risk Management & Fallback Strategies

| Potential Risk | Root Cause | Preventive Strategy / Automated Fallback |
| :--- | :--- | :--- |
| **GPS Satellite Loss** | Dense canopy, indoor environment | Firmware maintains last known restriction; UI displays `WAITING FOR GPS FIX`. |
| **Ultrasonic Sensor Glitch** | Acoustic reflection absorption | Multi-sample median filtering ($N=5$); 4× IR proximity sensors provide physical backup. |
| **Video Stream Latency Lag** | Wi-Fi network congestion | Backend stream proxy drops stale buffered frames, enforcing `max_buffer_size=1`. |
| **Microcontroller Hang / Crash** | Memory leak or infinite loop | FreeRTOS hardware watchdog timer (WDT) triggers automatic reboot in $<2\text{s}$. |
| **AI False Positive Braking** | Shadow or lighting artifact | Dual-frame confirmation requirement ($\ge 2$ consecutive frames with confidence $\ge 0.65$). |
| **Network Disconnection** | Rover moves out of Wi-Fi range | Drive controller safety watchdog halts motors if no heartbeat received for $>3\text{s}$. |
