# 04. Technology Stack

## 1. Executive Summary

This document specifies the comprehensive technology stack across all tiers of the **ReckonBot V2X (GeoPace Edition)** mobile robotics platform, detailing hardware microcontrollers, sensors, actuators, firmware runtimes, backend frameworks, communication protocols, frontend libraries, and AI vision engines.

---

## 2. Hardware Technologies & Specifications

| Subsystem              | Component Name           | Model / Specification                          | Technical Role                                                           |
| :--------------------- | :----------------------- | :--------------------------------------------- | :----------------------------------------------------------------------- |
| **Main MCU**           | ESP32 DevKit V1          | Dual-Core Xtensa 32-bit LX6 @ 240 MHz          | Real-time vehicle drive control, GPS parsing, PWM generation, web server |
| **Vision Node**        | ESP32-CAM (AI Thinker)   | ESP32-S + 4MB External PSRAM                   | Dedicated video capture and HTTP MJPEG streaming                         |
| **Camera Sensor**      | OmniVision OV2640        | 2-Megapixel (UXGA max, VGA 640×480 used)       | 8-bit parallel DVP camera interface                                      |
| **GPS Module**         | u-blox NEO-6M            | 50-Channel GPS engine, NMEA 0183               | UART2 satellite navigation, 1–5 Hz update rate                           |
| **Ultrasonic Ranging** | HC-SR04                  | 40 kHz ultrasound, 2 cm – 400 cm range         | Non-contact medium-range obstacle detection & auto-braking               |
| **Infrared Proximity** | 4× IR Reflective Modules | Active infrared emitter/receiver pair          | Short-range perimeter collision alignment                                |
| **Environmental**      | DHT11 / DHT22            | Single-bus digital sensor                      | Ambient temperature (0–50°C) and humidity (20–90% RH)                    |
| **Motor Driver**       | L298N Dual H-Bridge      | Up to 2A per channel, dual bridge              | 4WD DC gear motor speed and direction switching                          |
| **Drive Motors**       | 4× TT Gear Motors        | 3V–6V DC geared DC motors (1:48 ratio)         | Chassis propulsion and differential steering                             |
| **Chassis**            | 4WD Robotic Frame        | 4-Wheel dual-layer acrylic chassis             | Mechanical structure, wheel mounts, electronics platform                 |
| **Power Bank**         | 3S 18650 Li-ion Battery  | 3× 3.7V cells in series (11.1V nom, 12.6V max) | Main vehicle power source                                                |
| **Audio Transducer**   | Active 5V Buzzer         | BC547 NPN transistor switched                  | Multi-pattern audible alerts and horn signaling                          |
| **Display**            | 16×2 Character LCD       | PCF8574 I2C backpack adapter (0x27 / 0x3F)     | On-chassis status, IP address, and telemetry display                     |

---

## 3. Firmware Technologies (C++ / PlatformIO / FreeRTOS)

| Technology / Library           | Version       | Role in Subsystem                                                   |
| :----------------------------- | :------------ | :------------------------------------------------------------------ |
| **PlatformIO Core**            | `6.x`         | Embedded build system, library manager, and board profile tool      |
| **Arduino Core for ESP32**     | $\ge 3.0.0$   | Core embedded runtime and hardware abstraction layer (HAL)          |
| **FreeRTOS**                   | Native ESP32  | Preemptive multitasking scheduler for kinematics, sensors & comms   |
| **TinyGPSPlus**                | `v1.0.3`      | Stream parser for NMEA sentences (`$GPRMC`, `$GPGGA`) over UART2    |
| **esp_camera**                 | Espressif SDK | Hardware camera driver configuring OV2640 DMA buffers and PSRAM     |
| **LEDC API**                   | ESP32 Core    | Hardware PWM generation for motor speed modulation (channels 0 & 1) |
| **WiFi.h & WebServer.h**       | ESP32 Core    | 802.11 b/g/n Wi-Fi station mode and embedded REST server            |
| **Wire.h & LiquidCrystal_I2C** | `v1.1.4`      | Hardware I2C communication with PCF8574 LCD display                 |

---

## 4. Backend Gateway Technologies (Node.js / TypeScript / Express 5)

| Technology              | Version    | Purpose                                                                    |
| :---------------------- | :--------- | :------------------------------------------------------------------------- |
| **Node.js**             | `20+ LTS`  | High-throughput backend runtime environment                                |
| **TypeScript**          | `5.x`      | Static typing, interface contracts, and schema validation                  |
| **Express**             | `5.0`      | Core REST API gateway, SSE broker, and multipart stream proxy              |
| **Socket.IO**           | `4.8+`     | Real-time full-duplex WebSocket gateway for 10Hz telemetry and control     |
| **BullMQ**              | `5.x`      | Redis-backed background queues for telemetry archiving and PDF reports     |
| **Redis (ioredis)**     | `7.x`      | Pub/Sub broker, rate limiter cache, and BullMQ task state persistence      |
| **Firebase Admin SDK**  | `12.x`     | Cloud Firestore persistence, Custom Claims RBAC, and Auth ID verification  |
| **Zod**                 | `3.23+`    | Runtime environment variable and HTTP request payload validation           |
| **Winston / Pino**      | Latest     | Structured JSON logging with trace correlation IDs                         |

---

## 5. Frontend Technologies (Next.js 15 App Router & React 19)

| Technology       | Version  | Purpose                                                                                                            |
| :--------------- | :------- | :----------------------------------------------------------------------------------------------------------------- |
| **Next.js**      | `15.x`   | App Router framework providing SSR, Edge middleware RBAC, routing, and asset optimization                          |
| **React**        | `19.0.0` | Declarative UI library for interactive HUD widgets and teleoperation cockpits                                      |
| **Tailwind CSS** | `4.0.0`  | Utility-first CSS framework for responsive layouts, styling tokens, and dark mode                                  |
| **Zustand**      | `4.5+`   | Lightweight, high-performance client state management for live 10Hz telemetry and controls                         |
| **Lucide React** | Latest   | Icon library for navigation, telemetry gauges, controls, and status indicators                                    |
| **Leaflet / MapLibre** | Latest | Interactive GPS map visualization rendering real-time vehicle coordinates and geofence rings                  |
| **Axios**        | `1.7+`   | Promise-based HTTP client with request/response interceptors for Firebase Auth tokens                               |

---

## 6. AI & Computer Vision Stack (FastAPI + YOLOv8 + ONNX)

| Technology             | Version  | Role                                                                     |
| :--------------------- | :------- | :----------------------------------------------------------------------- |
| **Python**             | `3.11+`  | Core AI microservice runtime                                             |
| **FastAPI**            | `0.110+` | High-throughput async REST & WebSocket microservice                     |
| **Ultralytics YOLOv8** | `v8.1+`  | Object detection neural network for obstacle and pedestrian recognition  |
| **ONNX Runtime**       | `1.17+`  | Cross-platform accelerated inference (CPU, CUDA, TensorRT)               |
| **OpenCV (`cv2`)**     | `4.9.0`  | Frame decoding, geometric depth trigonometry, and bounding box drawing   |
| **PyTorch**            | `2.2+`   | Deep learning training, fine-tuning, and weight checkpoint exports       |
| **Pydantic**           | `2.x`    | Request/response schema validation and type enforcement                  |

---

## 7. Communication Protocols & Standards

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Communication Protocols                         │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Layer               │ Protocol         │ Payload / Format              │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ MCU <-> GPS         │ NMEA 0183 (UART) │ Raw ASCII sentences @ 9600bd  │
│ MCU <-> Backend     │ HTTP REST        │ JSON telemetry & commands     │
│ ESP32-CAM <-> Server│ HTTP MJPEG       │ multipart/x-mixed-replace VGA │
│ Server <-> Frontend │ SSE (EventStream)│ Server-Sent Events (JSON)     │
│ Server <-> Frontend │ WebSockets (WS)  │ Socket.IO 10Hz JSON frames    │
│ LCD <-> MCU         │ I2C              │ Standard 100 kHz I2C bus      │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 8. Related Documentation

- [03_Project_Structure.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/03_Project_Structure.md) — Source code directory organization.
- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Electrical pinouts and wiring.
- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend gateway specifications.
- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — Frontend architecture details.
- [Pages.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/Pages/Pages.md) — Master page inventory and specifications.
