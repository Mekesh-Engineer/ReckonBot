# 03. Project Structure & Codebase Architecture

## 1. Executive Summary

This document details the redesigned, production-grade enterprise codebase architecture for the **ReckonBot V2X (GeoPace Edition)** platform. The codebase is structured as a modular, decoupled full-stack monorepo uniting:
- **Firmware Subsystem (`firmware/`)**: Embedded dual-microcontroller C++ PlatformIO code with FreeRTOS multitasking for the ESP32 DevKit (Drive, GPS Geofencing, Ultrasonic, IR, Buzzer, LCD) and ESP32-CAM (OV2640 PSRAM MJPEG streaming).
- **AI Perception Service (`ai-service/`)**: Python 3.11+ FastAPI microservice running YOLOv8 obstacle and human detection, monocular geometric depth estimation, and sub-50ms emergency braking triggers with ONNX Runtime and TensorRT support.
- **Backend Gateway & Telemetry Broker (`backend/`)**: Node.js / TypeScript Express 5 server with BullMQ job queues, Redis Pub/Sub, Socket.IO 10Hz streaming, SSE event broadcasting, chunked multipart stream proxy, and Firebase Admin SDK persistence.
- **Web Command Cockpit (`src/`)**: Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 4 dashboard featuring multi-role access control, live video streaming with AI bounding boxes, dual motor PWM gauges, geofence proximity meters, touch D-Pad, and safety audit logs.
- **Models & Checkpoints (`models/`)**: Neural network checkpoints, quantized ONNX models, class labels, and camera calibration parameters.
- **Firebase Infrastructure (`firebase/`)**: Cloud Firestore security rules, composite indexes, and storage security policies.
- **Infrastructure as Code (`infrastructure/`)**: Multi-stage Docker configurations, Kubernetes manifests, Helm charts, Terraform IaC, and GitHub Actions CI/CD workflows.
- **Documentation Suite (`Docs/`)**: 29 system architecture specifications and dedicated user-facing page design specifications (`Docs/Pages/`).

---

## 2. Complete Monorepo Directory Tree

```text
ReckonBot/
│
├── Docs/                                       # System Design & Architecture Specifications
│   ├── 01_Project_Overview.md                  # Executive summary, mission statement & problem context
│   ├── 02_Features_and_Functionality.md        # Core capabilities, geofencing, obstacle avoidance & vision
│   ├── 03_Tech_Stack.md                        # Master technology matrix (Hardware, Firmware, Backend, AI, Web)
│   ├── 04_System_Architecture.md               # 5-Tier system topology, data flow pipelines & boundaries
│   ├── 05_Agentic_AI_Model.md                  # Computer vision perception, YOLOv8 object & human detection
│   ├── 06_Data_Collection_and_Preprocessing.md # Video frames, NMEA logs & sensor dataset engineering
│   ├── 07_Model_Training_and_FineTuning.md     # Transfer learning, data augmentation & ONNX quantization
│   ├── 08_Agent_Workflows.md                   # Autonomous obstacle triage & emergency braking decision trees
│   ├── 09_AI_Ethics_and_Governance.md          # Visual privacy masking, safety governance & fail-safe guardrails
│   ├── 10_Authentication.md                    # Firebase Auth & JWT session lifecycle specification
│   ├── 11_SecurityRules.md                     # Firestore security policies, RBAC matrices & API rate limits
│   ├── 12_Access_Control.md                    # Role definitions (Public, Operator, Supervisor, Admin, Superadmin)
│   ├── 13_UI_UX_Guidelines.md                  # Design system, color palettes, dark mode tokens & ergonomics
│   ├── 14_StateManagement.md                   # Client-side state architecture (Zustand, SSE & WebSockets)
│   ├── 15_Styling.md                           # Tailwind CSS 4 design tokens, CSS variables & keyframe animations
│   ├── 16_User_Journey_Flows.md                # Operator teleoperation, incident audit & geofence editing flows
│   ├── 17_Testing.md                           # Unit, integration, hardware-in-the-loop (HIL) & E2E protocols
│   ├── 18_Performance_Benchmarking.md          # Latency budgets (<100ms video, 10Hz telemetry, PWM response)
│   ├── 19_Model_Drift_Monitoring.md            # Vision drift tracking, edge lighting shifts & false-positive metrics
│   ├── 20_Deployment.md                        # Multi-stage Docker, K8s manifests, Helm charts & CI/CD manual
│   ├── 21_Monitoring_and_Logging.md            # Winston/Pino structured logging, Prometheus & Grafana telemetry
│   ├── 22_Incident_Playbooks.md                # Emergency response runbooks (GPS loss, ultrasonic fail, camera drop)
│   ├── 23_Future_Roadmap.md                    # V2X mesh communication, SLAM lidar integration & fleet swarming
│   ├── API_Contract.md                         # OpenAPI 3.1 REST, WebSocket & SSE protocol specifications
│   ├── Agentic_AI_Prompt_Design.md             # Autonomous prompt engineering & safety supervisor agents
│   ├── Database_Schema.md                      # Cloud Firestore collections, document schemas & indexing rules
│   ├── Hardware_Spec.md                        # Dual-node schematics, pinout mapping & power budget (3S Li-ion)
│   ├── ProjectStructure.md                     # Monorepo directory tree & module reference guide
│   └── Pages/                                  # User Facing Page Specifications
│       ├── Pages.md                            # Complete page routing inventory & navigation hierarchy
│       ├── 01_Public_Pages_Spec.md             # Landing page, system specs & interactive demo previews
│       ├── 02_Operator_Pages_Spec.md           # Live teleoperation HUD, virtual D-Pad, horn & AI camera monitor
│       ├── 03_Supervisor_Pages_Spec.md         # Historical telemetry log viewer, audit timeline & PDF exporter
│       ├── 04_Admin_Pages_Spec.md              # Geofence boundary editor, speed calibrator & sensor thresholds
│       └── 05_Superadmin_Utility_Pages_Spec.md # Multi-robot fleet manager, node health & OTA updates
│
├── backend/                                    # Node.js/TypeScript Express 5 Server Gateway
│   ├── app/
│   │   ├── config/                             # Environment, Firebase & Redis configuration
│   │   │   ├── env.ts                          # Zod-validated environment schema
│   │   │   ├── firebase.ts                     # Firebase Admin SDK initialization & Firestore instance
│   │   │   ├── redis.ts                        # Redis connection pool for Pub/Sub & BullMQ queues
│   │   │   └── cors.ts                         # Whitelisted origins & stream proxy headers
│   │   ├── controllers/                        # Inbound HTTP route handlers
│   │   │   ├── telemetry.controller.ts         # Ingests MCU status (500ms) & updates in-memory TelemetryStore
│   │   │   ├── control.controller.ts           # Validates & forwards motor/horn commands to ESP32 DevKit
│   │   │   ├── stream.controller.ts            # Proxies ESP32-CAM MJPEG stream to browser with CORS headers
│   │   │   ├── geofence.controller.ts          # Zone CRUD & server-side Haversine distance validation
│   │   │   ├── alerts.controller.ts            # Queries safety incident logs & emergency trigger events
│   │   │   └── auth.controller.ts              # Firebase Custom Claims & session cookie management
│   │   ├── jobs/                               # BullMQ background queues & job definitions
│   │   │   ├── queues.ts                       # Queue declarations (telemetry-archive, alert-digest, report-gen)
│   │   │   └── workers/
│   │   │       ├── telemetryArchive.worker.ts  # Batches 10Hz telemetry records into Firestore historical logs
│   │   │       ├── alertDigest.worker.ts       # Aggregates auto-brake triggers & notifies supervisor channels
│   │   │       └── reportGenerator.worker.ts   # Asynchronously generates PDF/CSV operational telemetry exports
│   │   ├── middleware/                         # Express request middlewares
│   │   │   ├── auth.middleware.ts              # Firebase Auth ID token verification & user context attachment
│   │   │   ├── rbac.middleware.ts              # Role-Based Access Control (Superadmin, Admin, Supervisor, Operator)
│   │   │   ├── apiKey.middleware.ts            # X-API-Key validation for edge ESP32 microcontroller endpoints
│   │   │   ├── validation.middleware.ts        # Generic Zod request schema validator
│   │   │   ├── rateLimit.middleware.ts         # Redis-backed command throttling & brute-force prevention
│   │   │   └── error.middleware.ts             # Centralized error handler & RFC 7807 problem details formatter
│   │   ├── routes/                             # Express REST API route trees
│   │   │   ├── telemetry.routes.ts             # /api/bot1/telemetry & /api/bot1/events (SSE broker)
│   │   │   ├── control.routes.ts               # /api/bot1/control & /api/bot1/horn endpoints
│   │   │   ├── stream.routes.ts                # /api/bot1/stream (MJPEG video proxy)
│   │   │   ├── geofence.routes.ts              # /api/bot1/geofence (Perimeter CRUD & active check)
│   │   │   ├── alerts.routes.ts                # /api/bot1/alerts (Safety incident history)
│   │   │   ├── auth.routes.ts                  # /api/auth/session & /api/auth/claims
│   │   │   └── health.routes.ts                # /healthz & /readyz liveness/readiness probes
│   │   ├── services/                           # Internal business services (MQTT/REST logic, Firebase integration)
│   │   │   ├── telemetryStore.service.ts       # In-memory thread-safe rolling 50-sample telemetry buffer
│   │   │   ├── sseBroker.service.ts            # Server-Sent Events client registry & broadcast multiplexer
│   │   │   ├── streamProxy.service.ts          # HTTP multipart/x-mixed-replace stream consumer & pipe relay
│   │   │   ├── deviceClient.service.ts         # HTTP REST client dispatching commands to ESP32 DevKit
│   │   │   ├── geofence.service.ts             # Haversine distance math & boundary restriction evaluator
│   │   │   ├── auditLogger.service.ts          # Security & safety incident Firestore persistence service
│   │   │   └── firebase.service.ts             # Firestore read/write query mappings & batch writers
│   │   ├── sockets/                            # Socket.IO WebSocket gateway routing & lifecycle
│   │   │   ├── socketServer.ts                 # Socket.IO server bootstrap with Redis adapter
│   │   │   ├── connectionManager.ts            # Client heartbeat tracking & room-based subscriptions
│   │   │   └── handlers/
│   │   │       ├── telemetry.socket.ts         # High-frequency (10Hz) telemetry event emitters
│   │   │       ├── control.socket.ts           # Ultra-low-latency motor joystick command listeners
│   │   │       └── alert.socket.ts             # Instant emergency stop & auto-brake alert broadcasts
│   │   └── utils/                              # Internal helpers (logger, custom exception handlers)
│   │       ├── logger.ts                       # Structured Winston/Pino logger with JSON format
│   │       ├── haversine.ts                    # Geodesic distance calculation algorithm
│   │       └── exceptions.ts                   # Custom domain exceptions (DeviceOfflineError, GeofenceViolation)
│   ├── server.ts                               # Backend application entry point
│   ├── Dockerfile                              # Multistage backend container setup
│   ├── tsconfig.json                           # Backend TypeScript compiler settings
│   └── package.json                            # Backend runtime dependencies & scripts
│
├── ai-service/                                 # Python FastAPI AI Microservice
│   ├── app/
│   │   ├── api/                                # REST & WebSocket endpoints (forecasting, battery, optimization)
│   │   │   ├── routes/
│   │   │   │   ├── inference.py                # Single/batch frame object detection endpoint
│   │   │   │   ├── stream_consumer.py          # Background task consuming & analyzing ESP32-CAM MJPEG
│   │   │   │   ├── calibration.py              # Camera intrinsics & monocular depth calibration
│   │   │   │   └── health.py                   # GPU VRAM usage, inference latency & model status
│   │   │   └── dependencies.py                 # FastAPI dependency injection (ModelService, Settings)
│   │   ├── core/                               # App configurations and system lifecycle
│   │   │   ├── config.py                       # Pydantic BaseSettings (CUDA enabled, model paths, thresholds)
│   │   │   ├── logging.py                      # Python structlog / JSON logging setup
│   │   │   └── events.py                       # Startup/shutdown lifecycle hooks (warm up PyTorch/ONNX)
│   │   ├── models/                             # PyTorch/ONNX runtime model loading scripts
│   │   │   ├── yolo_loader.py                  # Ultralytics YOLOv8 PyTorch model runner
│   │   │   ├── onnx_runtime.py                 # ONNX Runtime execution provider (CPU / CUDA / TensorRT)
│   │   │   └── model_registry.py               # Dynamic model version switching & fallback registry
│   │   ├── pipeline/                           # Image processing & detection pipeline
│   │   │   ├── image_decoder.py                # Raw MJPEG byte buffer to OpenCV BGR NumPy matrix
│   │   │   ├── preprocessor.py                 # Letterboxing, normalization & tensor formatting
│   │   │   ├── detector.py                     # Forward pass execution for obstacles & living persons
│   │   │   ├── postprocessor.py                # Non-Maximum Suppression (NMS) & confidence filtering
│   │   │   └── depth_estimator.py              # Geometric monocular depth trigonometry
│   │   ├── schemas/                            # Pydantic input/output validation schemas
│   │   │   ├── detection.py                    # Bounding box coordinates, class label, confidence & distance
│   │   │   ├── inference.py                    # Inference request/response payloads
│   │   │   └── telemetry.py                    # Vision health metrics & frame rate stats
│   │   ├── services/                           # Internal AI services (anomaly detection, dynamic collision guard)
│   │   │   ├── stream_service.py               # Asynchronous MJPEG stream ingestion worker
│   │   │   ├── collision_guard.py              # Proximity analyzer (<0.5m critical emergency trigger)
│   │   │   ├── emergency_dispatcher.py         # Instant HTTP POST dispatcher to ESP32 DevKit /control?cmd=stop
│   │   │   └── annotation_service.py           # In-memory bounding box overlay rendering on live stream
│   │   └── main.py                             # AI service ASGI entry point
│   ├── requirements.txt                        # Python package requirements
│   └── Dockerfile                              # AI service container definition
│
├── src/                                        # Next.js Frontend (App Router + TS)
│   ├── app/                                    # Next.js App Router Page Tree
│   │   ├── layout.tsx                          # Root layout (Theme providers, notifications container)
│   │   ├── page.tsx                            # Landing / public home page
│   │   ├── providers.tsx                       # Client-side Context Providers wrapper
│   │   ├── admin/                              # Admin Configuration views
│   │   │   └── page.tsx                        # Geofence perimeter management & speed limit calibration
│   │   ├── auth/                               # Credentials and password reset flow pages
│   │   │   ├── login/
│   │   │   │   └── page.tsx                    # User/Operator credential login
│   │   │   └── reset/
│   │   │       └── page.tsx                    # Password reset interface
│   │   ├── dashboard/                          # Core operator metrics & forecasting overview page
│   │   │   └── page.tsx                        # Real-time HUD, motor speed gauges & sensor telemetry
│   │   ├── operator/                           # Manual relay & motor overrides control panel page
│   │   │   └── page.tsx                        # Dedicated teleoperation cockpit (Virtual D-Pad, live camera)
│   │   ├── superadmin/                         # Platform tenant & multi-robot management utilities page
│   │   │   └── page.tsx                        # Fleet overview, node diagnostics & OTA updates
│   │   └── supervisor/                         # Historical log queries & reports generator page
│   │       └── page.tsx                        # Incident audit timeline, telemetry playback & PDF export
│   │
│   ├── assets/                                 # Static files served directly (favicons, manifests, alert audio)
│   │   ├── brand/
│   │   │   └── logo.svg
│   │   └── audio/
│   │       ├── alert-beep.mp3
│   │       └── emergency-stop.mp3
│   │
│   ├── components/                             # Stateless Presentation UI Components (with 'use client' as needed)
│   │   ├── alerts/                             # Notification banners & active alarms warnings
│   │   │   ├── StatusBanner.tsx                # Dynamic color-coded safety indicator
│   │   │   ├── EmergencyStopModal.tsx          # Confirmation dialog for E-Stop overrides
│   │   │   └── ToastNotification.tsx           # Real-time toast alert wrapper
│   │   ├── auth/                               # LoginForm, CustomClaimsGuard, PasswordResetForm
│   │   │   ├── LoginForm.tsx
│   │   │   ├── PasswordResetForm.tsx
│   │   │   └── CustomClaimsGuard.tsx
│   │   ├── charts/                             # Recharts wrappers (SankeyPowerFlow, HistoricalCharts, MotorGauges)
│   │   │   ├── MotorSpeedGauges.tsx            # Animated dual SVG radial gauges for PWM
│   │   │   ├── GeofenceProximityBar.tsx        # Linear distance-to-zone meter
│   │   │   ├── TelemetryLineChart.tsx          # Real-time multi-series sensor trends
│   │   │   └── BatteryHealthGauge.tsx          # 3S Li-ion battery voltage & state-of-health
│   │   ├── control/                            # RelayOverrideToggles, FailsafeTriggerButtons, VirtualDPad
│   │   │   ├── VirtualDPad.tsx                 # 8-way touch D-Pad for vehicle teleoperation
│   │   │   ├── EmergencyStopButton.tsx         # Large pulsing red emergency stop button
│   │   │   ├── HornTriggerButton.tsx           # Horn actuation button with quiet-zone suppression
│   │   │   └── KeyboardHelperBar.tsx           # Keyboard shortcuts reference guide (WASD, Space, H)
│   │   ├── forms/                              # Generic validated forms wrappers
│   │   │   ├── GeofenceForm.tsx                # Geofence boundary & radius editor
│   │   │   ├── ThresholdForm.tsx               # Safety distance threshold calibration form
│   │   │   └── InputField.tsx                  # Reusable input field with validation
│   │   ├── layouts/                            # SidebarNav, HeaderBar, Footer, PageWrapper
│   │   │   ├── HeaderBar.tsx                   # Top bar with connection status & bot selector
│   │   │   ├── SidebarNav.tsx                  # Responsive collapsible sidebar navigation
│   │   │   ├── PageWrapper.tsx                 # Standardized layout wrapper with breadcrumbs
│   │   │   └── Footer.tsx                      # System status, version info & copyright footer
│   │   ├── maps/                               # Map visualizations
│   │   │   └── LiveGeofenceMap.tsx             # Interactive GPS map showing vehicle & geofence rings
│   │   ├── tables/                             # TelemetryLogTable, AuditHistoryList
│   │   │   ├── TelemetryLogTable.tsx           # High-density historical sensor table
│   │   │   ├── AuditHistoryList.tsx            # Safety incident event audit list
│   │   │   └── FleetDeviceTable.tsx            # Multi-robot fleet connectivity table
│   │   ├── video/                              # Camera stream & AI bounding box overlays
│   │   │   ├── LiveVideoPlayer.tsx             # Canvas/Image stream player consuming proxied MJPEG feed
│   │   │   ├── BoundingBoxOverlay.tsx          # Drawing YOLOv8 detection boxes & depth tags
│   │   │   └── CameraControls.tsx              # Resolution switcher & snapshot tool
│   │   └── ui/                                 # Primitives (Button, Modal, Card, Badge, Input, Tabs)
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Badge.tsx
│   │       ├── Modal.tsx
│   │       ├── Tabs.tsx
│   │       └── Tooltip.tsx
│   │
│   ├── features/                               # Modular Feature Components
│   │   ├── auth/                               # Signup & credentials workflow wrappers
│   │   ├── booking/                            # Demo scheduler modules
│   │   ├── cockpit/                            # Unified teleoperation cockpit view
│   │   ├── home/                               # Landing page widgets & analytics previews
│   │   ├── monitoring/                         # Live telemetry monitoring grid
│   │   └── reports/                            # Operational report generator
│   │
│   ├── hooks/                                  # Custom React Hooks (State/Lifecycle logic helpers)
│   │   ├── useTelemetry.ts                     # Telemetry ingestion via SSE / WebSocket
│   │   ├── useKeyboardControls.ts              # Desktop keyboard event listener (WASD, Space, H)
│   │   ├── useVideoStream.ts                   # Camera stream state, error handling & reconnect loop
│   │   ├── useGeofence.ts                      # Geofence status & distance calculation hook
│   │   ├── useSocket.ts                        # Socket.IO connection & subscription manager
│   │   └── useAuth.ts                          # Firebase Auth session state & RBAC hook
│   │
│   ├── lib/                                    # 3rd-Party SDK & Client Config Wrappers
│   │   ├── axios.ts                            # HTTP Client instance with headers interceptor
│   │   ├── constants.ts                        # App-wide constants (URLs, speed limits, geofence defaults)
│   │   ├── firebase.ts                         # Firebase Client SDK & Auth configuration
│   │   ├── logger.ts                           # Client-side logger utility
│   │   ├── utils.ts                            # Styling & classnames joining helper (clsx + twMerge)
│   │   └── websocket.ts                        # WebSocket state machine client wrapper
│   │
│   ├── services/                               # Network Request Modules
│   │   ├── ai.service.ts                       # Calls to FastAPI AI microservice endpoints
│   │   ├── auth.service.ts                     # Auth REST/SDK calls
│   │   ├── firebase.ts                         # Direct Firestore read/write query maps
│   │   ├── relay.service.ts                    # Relay & motor action override REST requests
│   │   ├── report.service.ts                   # BullMQ report request triggers
│   │   ├── socket.service.ts                   # Socket.IO WebSocket subscriptions manager
│   │   └── telemetry.service.ts                # Telemetry historical log queries & SSE stream
│   │
│   ├── shared/                                 # Shared Types, Schemas, & Constants
│   │   ├── types/
│   │   │   ├── telemetry.types.ts              # Telemetry payload, sensor readings & fix state
│   │   │   ├── control.types.ts                # Directional verbs, PWM values & horn state
│   │   │   ├── geofence.types.ts               # GeoZone structure, zone status & distance
│   │   │   ├── detection.types.ts              # Bounding box, class IDs, confidence & depth
│   │   │   ├── alert.types.ts                  # Incident classifications (Auto-Brake, Stop)
│   │   │   └── auth.types.ts                   # User roles & Custom Claims
│   │   └── schemas/
│   │       ├── control.schema.ts
│   │       ├── geofence.schema.ts
│   │       └── telemetry.schema.ts
│   │
│   ├── store/                                  # Zustand Global Stores
│   │   ├── alertStore.ts                       # Active alarm alarms & notifications state
│   │   ├── authStore.ts                        # Active user object & Custom Claims states
│   │   ├── energyStore.ts                      # Battery health & power consumption analytics
│   │   ├── systemStore.ts                      # Live 10Hz telemetry updates & socket status
│   │   ├── geofenceStore.ts                    # Geofence perimeters & distance metrics
│   │   └── zustand/                            # Internal state configuration directory
│   │
│   ├── styles/                                 # CSS Modules & Styling Variables
│   │   ├── animations.css                      # Custom keyframes for radial gauges & radar sweep
│   │   ├── base.css                            # Browser normalization & core rules
│   │   ├── globals.css                         # Typography & element defaults (Next.js entry)
│   │   ├── utilities.css                       # Flex, layout, and position shorthand classes
│   │   └── variables.css                       # CSS Custom Properties (Colors, spacings, borders)
│   │
│   ├── utils/                                  # Metric Conversion & Math Helpers
│   │   ├── haversine.ts                        # Geodesic distance calculation
│   │   ├── formatters.ts                       # Formatting for speed, GPS coordinates & timestamps
│   │   └── geometry.ts                         # Coordinate mapping for canvas bounding boxes
│   │
│   ├── middleware.ts                           # Next.js Middleware for session/role RBAC verification
│   └── next-env.d.ts                           # Next.js environment typings
│
├── firmware/                                   # ESP32 C++ PlatformIO Code
│   ├── include/                                # C++ Header files
│   │   ├── pins.h                              # Master GPIO allocations for ESP32 DevKit & ESP32-CAM
│   │   ├── config.h                            # Wi-Fi SSID, credentials, server IPs, geofence coordinates
│   │   └── protocol.h                          # JSON telemetry schemas & command string constants
│   ├── lib/                                    # Custom hardware peripheral drivers
│   │   ├── buzzer_fsm/                         # Non-blocking audio tone state machine
│   │   ├── gps_geofence/                       # TinyGPSPlus UART2 & Haversine distance engine
│   │   ├── lcd_display/                        # PCF8574 I2C 16x2 LCD status renderer
│   │   ├── motor_driver/                       # LEDC PWM & L298N H-Bridge kinematics
│   │   ├── sensors/                            # HC-SR04 ultrasonic, 4x IR & DHT11 acquisition
│   │   └── telemetry/                          # JSON serialization & HTTP client
│   ├── src/
│   │   ├── main.cpp                            # Firmware main FreeRTOS scheduler & loops
│   │   ├── communication/                      # WiFi & WebSocket streaming controllers
│   │   ├── power_management/                   # ADC voltage safety loop & battery monitoring
│   │   ├── relay/                              # Relay output & motor driver pin configurations
│   │   ├── sensors/                            # ADC reading, ultrasonic timing & IR proximity
│   │   └── telemetry/                          # Telemetry packing & JSON structures
│   ├── test/                                   # Hardware test modules
│   └── platformio.ini                          # PlatformIO library configuration & board profiles
│
├── firebase/                                   # Firebase Setup & Infrastructure Rules
│   ├── .firebaserc                             # Active Firebase project bindings
│   ├── firebase.json                           # Firebase CLI services setups
│   ├── firestore.rules                         # Cloud Firestore data read/write rules
│   ├── indexes.json                            # Firestore index configurations
│   └── storage.rules                           # Firebase Storage security policies
│
├── models/                                     # ML Model Checkpoints & ONNX Weights
│   ├── anomaly_detection/                      # Anomaly detection model assets
│   ├── battery_health/                         # State of Health model weights
│   ├── checkpoints/                            # Saved PyTorch intermediate checkpoints
│   ├── yolov8_obstacle/                        # YOLOv8 weights for cones, barriers & obstacles
│   ├── yolov8_person/                          # YOLOv8 weights for pedestrian detection
│   ├── onnx/                                   # Production-ready ONNX model files
│   └── metadata/                               # Class labels & camera calibration parameters
│
├── infrastructure/                             # Infrastructure as Code (IaC) & Orchestration
│   ├── docker/                                 # Multi-environment Docker configs
│   │   ├── backend.Dockerfile
│   │   ├── ai-service.Dockerfile
│   │   ├── frontend.Dockerfile
│   │   └── nginx.Dockerfile
│   ├── github-actions/                         # GitHub actions runners & CI/CD workflows
│   │   ├── lint-and-test.yml
│   │   ├── build-containers.yml
│   │   └── deploy-prod.yml
│   ├── helm/                                   # Kubernetes Helm charts configurations
│   │   └── reckonbot/
│   │       ├── Chart.yaml
│   │       ├── values.yaml
│   │       └── templates/
│   ├── k8s/                                    # Kubernetes deployment manifests
│   │   ├── namespace.yaml
│   │   ├── backend.yaml
│   │   ├── ai-service.yaml
│   │   ├── frontend.yaml
│   │   └── ingress.yaml
│   └── terraform/                              # Terraform code provisioning resources
│       ├── main.tf
│       ├── variables.tf
│       └── outputs.tf
│
├── public/                                     # Static files served directly by Next.js
│   ├── favicon.ico
│   ├── robots.txt
│   └── sitemap.xml
│
├── docker-compose.yml                          # Docker Compose configuration (FastAPI + Express + Nginx + Redis)
├── package.json                                # Frontend & Monorepo script dependencies
├── tsconfig.json                               # Next.js/Frontend TypeScript configurations
├── next.config.ts                              # Next.js application configuration file
└── README.md                                   # Root project overview & setup guide
```

---

## 3. Core Architectural Subsystems & Responsibilities

### 3.1 Embedded Firmware Subsystem (`firmware/`)
The firmware subsystem is built using PlatformIO and the Arduino/ESP-IDF framework with FreeRTOS. It is decoupled into two independent execution nodes:
1. **Master Drive & Safety Controller (`ESP32 DevKit`)**:
   - Manages LEDC PWM motor signals to the L298N Dual H-Bridge driver.
   - Continuously ingests NMEA GPS sentences via UART2 and calculates Haversine geodesic distance to preconfigured geofences.
   - Executes non-blocking ultrasonic distance timing (HC-SR04) and automatically cuts motor PWM to 0 if an obstacle is detected $<20\text{ cm}$.
   - Evaluates 4× IR reflective sensors for tight perimeter collision detection.
   - Manages non-blocking multi-pattern buzzer tones (Zone Entry, Zone Exit, Blocked Horn Alert, Obstacle Warning).
   - Renders telemetry to an on-chassis PCF8574 I2C 16×2 LCD screen.
   - Dispatches telemetry JSON payloads over Wi-Fi every 500 ms to the backend gateway.
2. **Dedicated Vision Node (`ESP32-CAM AI Thinker`)**:
   - Drives the OmniVision OV2640 2MP camera module using direct-to-PSRAM frame buffers.
   - Runs an embedded HTTP server on Port 81 delivering a continuous VGA (640×480) MJPEG video stream (`/stream`).
   - Remains completely isolated from motor and safety sensor interrupts, eliminating frame drops and timing jitter.

### 3.2 AI Perception Microservice (`ai-service/`)
The AI perception microservice is implemented in Python 3.11+ using FastAPI:
- Consumes the live MJPEG stream asynchronously via an internal background consumer.
- Runs YOLOv8 neural network inference (PyTorch, ONNX Runtime, or TensorRT FP16) to localize physical obstacles (traffic cones, barriers, vehicles) and living persons / pedestrians.
- Computes real-world monocular depth and distance estimation using ground-plane trigonometry ($d = \frac{f \cdot H}{h}$).
- Evaluates collision risk; if a pedestrian or obstacle is detected within critical proximity ($<0.5\text{m}$), the service dispatches an immediate safety override command (`POST /control?cmd=stop`) directly to the drive controller.

### 3.3 Backend Gateway & Telemetry Broker (`backend/`)
The backend orchestrator is built with Node.js, TypeScript, and Express 5:
- **Telemetry Ingestion & Caching**: Receives 500ms telemetry POSTs from the ESP32 DevKit, stores the latest state in a thread-safe in-memory `TelemetryStore`, and maintains a rolling 50-sample buffer.
- **Real-Time Distribution**: Pushes telemetry updates to web clients via Server-Sent Events (SSE) on `/api/bot1/events` and bidirectional Socket.IO on 10Hz channels.
- **Stream Proxying**: Consumes the ESP32-CAM MJPEG stream and proxies it to browsers on `/api/bot1/stream`, appending permissive CORS headers to prevent cross-origin and mixed-content blockades.
- **Asynchronous Task Processing**: Uses BullMQ with Redis to handle background telemetry archival to Cloud Firestore, alert digestion, and asynchronous PDF/CSV report generation.
- **Security & RBAC**: Implements Firebase Auth token validation and custom claims verification across 5 access tiers (Public, Operator, Supervisor, Admin, Superadmin).

### 3.4 Web Command Cockpit (`src/`)
The frontend is built using Next.js 15 (App Router), React 19, TypeScript, and Tailwind CSS 4:
- **Role-Gated App Router Views**:
  - `/`: Public landing page and feature showcase.
  - `/auth/login`, `/auth/reset`: Authentication and password recovery.
  - `/dashboard`: Live operator HUD with dual motor PWM gauges, geofence proximity bar, battery health, and real-time sensor cards.
  - `/operator`: Dedicated teleoperation cockpit featuring the live MJPEG video feed with AI bounding boxes, touch-enabled virtual 8-way D-Pad, pulsing emergency stop button, horn trigger, and keyboard shortcut guides.
  - `/supervisor`: Historical telemetry logs, audit incident timeline, and PDF report exporter.
  - `/admin`: Interactive geofence perimeter and radius editor, speed limit calibration, and safety threshold controls.
  - `/superadmin`: Multi-robot fleet fleet manager, node health diagnostics, and firmware OTA update manager.
- **State Management**: Lightweight Zustand stores (`systemStore`, `alertStore`, `authStore`, `geofenceStore`, `videoStore`) synced in real-time via SSE and Socket.IO.

### 3.5 Models, Infrastructure & Deployment
- **`models/`**: Stores PyTorch weights (`.pt`), optimized ONNX runtime graphs (`.onnx`), TensorRT engine scripts, and camera intrinsic calibration files.
- **`firebase/`**: Contains Cloud Firestore security rules, composite query indexes, and storage rules.
- **`infrastructure/`**: Complete DevOps toolchain including multi-stage Dockerfiles, Kubernetes manifests (`k8s/`), Helm charts (`helm/`), Terraform IaC, and GitHub Actions CI/CD workflows.

---

## 4. Related Documentation

- [01_Project_Overview.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/01_Project_Overview.md) — System overview.
- [04_Tech_Stack.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/04_Tech_Stack.md) — Master technology stack.
- [05_System_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md) — 5-tier architecture & data flows.
- [Pages.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/Pages.md) — Master page inventory and specifications.
