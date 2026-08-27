<p align="center">
  <img src="https://img.shields.io/badge/ReckonBot--V2X-Robotics%20Platform-0052cc?style=for-the-badge&logo=robot&logoColor=white" alt="ReckonBot V2X" />
</p>

<h1 align="center">🛰️ ReckonBot V2X</h1>

<p align="center">
  <strong>GPS-Aware Smart Mobile Robotic Vehicle with Remote Teleoperation, Real-Time Geofencing, Multi-Tiered Safety &amp; Dedicated Live Vision</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ESP32-DevKit-E7352C?style=flat-square&logo=espressif&logoColor=white" alt="ESP32 DevKit" />
  <img src="https://img.shields.io/badge/ESP32--CAM-AI%20Thinker-00599C?style=flat-square&logo=espressif&logoColor=white" alt="ESP32-CAM" />
  <img src="https://img.shields.io/badge/NEO--6M-GPS%20Module-4CAF50?style=flat-square&logo=satellite&logoColor=white" alt="GPS" />
  <img src="https://img.shields.io/badge/Ultrasonic-HC--SR04-blue?style=flat-square" alt="Ultrasonic" />
  <img src="https://img.shields.io/badge/Motor%20Driver-L298N-orange?style=flat-square" alt="L298N" />
  <img src="https://img.shields.io/badge/Power-11.1V%203S%20Li--ion-yellow?style=flat-square" alt="Power" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

**ReckonBot V2X (GeoPace Edition)** is a full-stack, GPS-aware smart mobile robotics platform combining edge-computed microcontroller drive control, dedicated ESP32-CAM video acquisition, real-time geofence safety enforcement, multi-tiered obstacle detection (IR, Ultrasonic, and AI vision), environmental monitoring, and a responsive web command dashboard.

---

## 📋 Table of Contents

- [🌟 Project Overview](#-project-overview)
- [❓ Problem Statement](#-problem-statement)
- [💡 Solution Overview](#-solution-overview)
- [✨ Key Features](#-key-features)
- [🏗️ System Architecture](#-system-architecture)
  - [Architecture Layers](#architecture-layers)
- [🔧 Hardware Architecture](#-hardware-architecture)
- [💻 Software Architecture](#-software-architecture)
- [📟 Firmware Overview](#-firmware-overview)
  - [Geofence Zones](#geofence-zones)
  - [Speed Settings](#speed-settings)
  - [Buzzer State Machine](#buzzer-state-machine)
  - [Obstacle Detection Logic](#obstacle-detection-logic)
  - [Emergency Stop Logic](#emergency-stop-logic)
- [🤖 AI Detection System](#-ai-detection-system)
- [🧰 Hardware Components & Specifications](#-hardware-components--specifications)
  - [Hardware Components](#hardware-components)
  - [GPS Specifications](#gps-specifications)
- [⚡ Power Supply Design](#-power-supply-design)
- [🔌 Circuit Design Summary](#-circuit-design-summary)
  - [Motor Wiring](#motor-wiring)
  - [GPS Module Wiring](#gps-module-wiring)
  - [IR Sensor Wiring](#ir-sensor-wiring)
  - [Ultrasonic Sensor Wiring](#ultrasonic-sensor-wiring)
  - [Temperature & Humidity Sensor Wiring](#temperature--humidity-sensor-wiring)
  - [LCD + I2C Wiring](#lcd--i2c-wiring)
  - [Buzzer Circuit](#buzzer-circuit)
  - [Horn Button](#horn-button)
  - [ESP32-CAM Connections](#esp32-cam-connections)
- [📍 Pin Configuration](#-pin-configuration)
- [🗺️ Geofencing Logic & Workflow](#-geofencing-logic--workflow)
  - [Zone Definition](#zone-definition)
  - [Distance Calculation](#distance-calculation)
  - [Geofence Workflow](#geofence-workflow)
  - [System Behavior](#system-behavior)
  - [Restricted-Zone Behavior](#restricted-zone-behavior)
  - [GPS-Loss Behavior](#gps-loss-behavior)
- [🌐 Web Dashboard Features](#-web-dashboard-features)
  - [Dashboard](#dashboard-1)
  - [Bot Control Page](#bot-control-page)
- [🎮 Control Interface](#-control-interface)
  - [Touch Controls](#touch-controls)
  - [Keyboard Controls](#keyboard-controls)
  - [Motor Commands](#motor-commands)
- [🔌 API Endpoints](#-api-endpoints)
  - [Status API](#status-api)
  - [Control API](#control-api)
  - [Horn API](#horn-api)
  - [WebSocket Communication](#websocket-communication)
- [🧪 Technology Stack](#-technology-stack)
  - [Hardware Technologies](#hardware-technologies)
  - [Software Technologies](#software-technologies)
  - [Libraries & Dependencies](#libraries--dependencies)
- [📁 Project Directory Structure](#-project-directory-structure)
- [🛠️ Installation & Setup](#-installation--setup)
  - [Prerequisites](#prerequisites)
  - [1. Install Required Software](#1-install-required-software)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Clone the Repository](#3-clone-the-repository)
  - [4. Configure the Project](#4-configure-the-project)
  - [5. Configure Geofence Zones](#5-configure-geofence-zones)
  - [6. Configure Sensors and Hardware](#6-configure-sensors-and-hardware)
- [📤 Firmware Upload Instructions](#-firmware-upload-instructions)
- [▶️ Running the Project](#-running-the-project)
  - [Startup Sequence](#startup-sequence)
  - [Accessing the Dashboard](#accessing-the-dashboard)
  - [Serial Monitor](#serial-monitor)
- [🧪 Testing & Validation](#-testing--validation)
  - [Pre-Test Checklist](#pre-test-checklist)
  - [Hardware Test Protocols](#hardware-test-protocols)
  - [Software Test Protocols](#software-test-protocols)
  - [AI Detection Tests](#ai-detection-tests)
  - [Obstacle Detection Tests](#obstacle-detection-tests)
  - [Geofence Tests](#geofence-tests)
  - [Iterative Testing Workflow](#iterative-testing-workflow)
  - [Parameters to Tune](#parameters-to-tune)
- [🩺 Troubleshooting Guide](#-troubleshooting-guide)
  - [GPS Issues](#gps-issues)
  - [Motor Issues](#motor-issues)
  - [Geofence Issues](#geofence-issues)
  - [Buzzer Issues](#buzzer-issues)
  - [IR Sensor Issues](#ir-sensor-issues)
  - [Ultrasonic Sensor Issues](#ultrasonic-sensor-issues)
  - [AI/Camera Issues](#aicamera-issues)
  - [Wi-Fi Issues](#wi-fi-issues)
  - [Dashboard Issues](#dashboard-issues)
  - [Control Issues](#control-issues)
- [🔮 Future Improvements / Roadmap](#-future-improvements--roadmap)
- [🤝 Contributing](#-contributing)
  - [Development Guidelines](#development-guidelines)
- [📄 License](#-license)
- [👤 Author](#-author)
- [📞 Contact](#-contact)
- [⭐ Acknowledgements](#-acknowledgements)

---

## 🌟 Project Overview

**ReckonBot V2X** is an edge-computed dual-node mobile robotics and Vehicle-to-Everything (V2X) platform designed to enforce automated physical safety policies while delivering real-time telemetry and low-latency video streaming to human operators.

The system decouples real-time physical control from heavy image capture and analytics across two dedicated processing units:
1. **Drive & Geofence Controller (`ESP32 DevKit`)**: Manages motor propulsion, differential steering, UART GPS acquisition, Haversine-based restricted zone enforcement, HC-SR04 ultrasonic range measurement, IR proximity detection, active buzzer alerts, environmental sensing, and Wi-Fi web serving.
2. **Vision Node (`ESP32-CAM AI Thinker`)**: Dedicated high-framerate image acquisition module using external 4MB PSRAM to stream VGA (640×480) MJPEG video over Wi-Fi.

---

## ❓ Problem Statement

In educational, medical (hospitals, dispensaries), and industrial campus environments, mobile vehicles and rovers present operational hazards:
- **Inconsistent Speed & Noise Violations**: Drivers or autonomous rovers frequently exceed safe speed limits or sound horns in quiet zones due to reliance on manual compliance.
- **Single-Point Safety Failures**: Standard rovers rely on a single sensor or vision camera, which can fail under bad lighting, GPS loss, or network latency.
- **Resource Bottlenecks on Microcontrollers**: Running high-resolution video streaming, motor PWM generation, and sensor parsing on a single ESP32 core causes task starvation, dropped control packets, and unsafe delays.

---

## 💡 Solution Overview

ReckonBot V2X resolves these challenges through an integrated multi-tiered safety and control architecture:
- 📍 **Automated GPS Geofencing**: On-device Haversine calculations automatically throttle motor PWM from 100% (255) to ~39% (100) inside designated quiet zones.
- 🔕 **Hardware Horn Blocking**: The buzzer horn is physically suppressed inside restricted zones; blocked activation attempts trigger rapid 3-beep warning alerts.
- 📏 **Multi-Tiered Obstacle Protection**: Combines 4× IR reflective sensors (short-range alignment), an HC-SR04 Ultrasonic sensor (medium-range distance auto-braking $< 20\text{ cm}$), and AI visual object detection.
- 📹 **Decoupled MJPEG Video Proxying**: ESP32-CAM buffers frames in PSRAM and streams via port 81; the orchestrator backend proxies the feed to resolve browser CORS/Mixed Content issues.
- 🌐 **Responsive Command Dashboard**: React + Tailwind CSS web interface with live telemetry, dynamic geofence maps, motor gauges, event logs, and touch D-pad / keyboard controls.

---

## ✨ Key Features

- **Smart Robotic Vehicle Capabilities**: Variable-speed 4WD drive system, differential steering, arc turning, and dynamic obstacle safety response.
- **Remote Vehicle Control**: Touch D-Pad, emergency stop button, and desktop keyboard shortcuts (`W`, `S`, `A`, `D`, `Space`, `H`).
- **GPS Tracking and Geofencing**: NEO-6M satellite acquisition, real-time latitude/longitude telemetry, and Haversine zone radius checking.
- **AI-Based Obstacle/Collision Detection**: Planned YOLOv8 deep learning model microservice for obstacle detection and proximity distance estimation.
- **Living-Person Detection**: Planned classification model for human pedestrian detection in quiet zones.
- **IR and Ultrasonic Obstacle Detection**: 4× IR proximity sensors combined with HC-SR04 non-contact ultrasonic distance measurement (2 cm to 400 cm).
- **Temperature and Humidity Monitoring**: Ambient environmental sensing via DHT single-bus digital sensor.
- **Real-Time Telemetry**: 500 ms automated status updates covering motor PWM, GPS fix, satellite count, distance to zone, ultrasonic distance, and uptime.
- **Camera Streaming**: Direct-to-PSRAM VGA MJPEG video streaming via ESP32-CAM.
- **Safety and Emergency-Stop Features**: Multi-tiered emergency stop triggers (manual UI stop, geofence speed capping, ultrasonic auto-brake $< 20\text{ cm}$, and AI vision stop).

---

## 🏗️ System Architecture

### Architecture Layers

```
┌───────────────────────────────────────────────────────────────────────────┐
│                           5. Web Application Layer                        │
│                 (React + Tailwind CSS Client Dashboard)                   │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │ REST API / WebSocket / SSE
┌─────────────────────────────────────▼─────────────────────────────────────┐
│                           4. Communication Layer                          │
│               (Flask / Express Backend Gateway & Stream Proxy)            │
└──────────────────┬─────────────────────────────────────┬──────────────────┘
                   │ HTTP GET/POST Commands              │ MJPEG Proxy /stream
┌──────────────────▼──────────────────┐   ┌──────────────▼──────────────────┐
│    2. Embedded Firmware Layer       │   │       3. AI / Vision Layer      │
│   (ESP32 DevKit Drive Controller)   │   │   (ESP32-CAM + YOLOv8 Service)  │
└──────────────────┬──────────────────┘   └──────────────┬──────────────────┘
                   │ GPIO Signal & Power                 │ Video Frames
┌──────────────────▼─────────────────────────────────────▼──────────────────┐
│                             1. Hardware Layer                             │
│ (L298N, 4WD TT Motors, NEO-6M GPS, HC-SR04, 4x IR, DHT, Buzzer, LCD, 3S) │
└───────────────────────────────────────────────────────────────────────────┘
```

1. **Hardware Layer**: Mechanical chassis, 3S battery array, L298N driver, TT gear motors, NEO-6M GPS, HC-SR04 ultrasonic sensor, 4× IR sensors, DHT sensor, active 5V buzzer, I2C LCD, and SPDT switch.
2. **Embedded Firmware Layer**: C++ sketch running on ESP32 DevKit handling non-blocking loop execution, LEDC PWM, UART2 GPS parsing, Haversine math, ultrasonic timing, and local HTTP server.
3. **AI / Vision Layer**: ESP32-CAM video acquisition paired with an external Python FastAPI + YOLOv8 + OpenCV AI inference microservice.
4. **Communication Layer**: Backend orchestrator handling REST routing, SSE event broadcasting, WebSocket telemetry channels, and MJPEG stream proxying.
5. **Web Application Layer**: React + Tailwind CSS user interface providing monitoring dashboards, live video player, telemetry arc gauges, and teleoperation controls.

---

## 🔧 Hardware Architecture

The vehicle is built upon a 4-wheel drive acrylic robotic chassis powered by three 3.7V 18650 Li-ion cells in series (11.1V nominal).

```text
                               ┌─────────────────────────────────────────┐
                               │     3x 3.7V Li-ion Batteries (3S)       │
                               │    11.1V Nominal (12.6V Max Charge)    │
                               └────────────────────┬────────────────────┘
                                                    │
                                            ┌───────▼───────┐
                                            │  SPDT Switch  │
                                            └───────┬───────┘
                                                    │ +11.1V Rail
                                  ┌─────────────────┴─────────────────┐
                                  │                                   │
                         ┌────────▼────────┐                 ┌────────▼────────┐
                         │   L298N VCC     │                 │ 100µF 16V Cap   │
                         │ (12V Input Pin) │                 │  Rail Smoothing │
                         └────────┬────────┘                 └─────────────────┘
                                  │
                       ┌──────────┴──────────┐ 5V Regulated Output
                       │ L298N 5V Out Terminal│
                       └──────────┬──────────┘
                                  │
         ┌────────────────────────┼────────────────────────┬────────────────────────┐
         │ 5V Power               │ 5V Power               │ 5V Power               │ 5V Power
┌────────▼────────┐      ┌────────▼────────┐      ┌────────▼────────┐      ┌────────▼────────┐
│ ESP32 DevKit Vin│      │ Active Buzzer (+)│      │  ESP32-CAM 5V   │      │ HC-SR04 VCC Pin │
└────────┬────────┘      └─────────────────┘      └─────────────────┘      └─────────────────┘
         │ 3.3V Regulated Output
┌────────▼────────┐
│ NEO-6M GPS VCC  │
└─────────────────┘
```

- **ESP32 DevKit**: Master drive controller running at 240 MHz. Handles non-blocking loops, GPS parsing, geofencing, PWM motor drive, and sensor interfaces.
- **ESP32-CAM**: Dedicated camera node equipped with OV2640 sensor and 4MB PSRAM, mounted on an elevated bracket.
- **NEO-6M GPS**: Position tracking module connected via UART2 (`GPIO16` RX).
- **L298N Motor Driver**: Dual H-bridge driver stepping down 11.1V to a regulated 5.0V output for logic components.
- **DC TT Gear Motors**: 4 motors driving the chassis (left pair wired in parallel on Channel A; right pair on Channel B).
- **Sensors**: Multi-layer obstacle protection via 4× IR reflective sensors (short range), HC-SR04 Ultrasonic sensor (medium range), and DHT sensor (environment).
- **Local Display**: 16×2 LCD with PCF8574 I2C adapter showing IP address, GPS fix status, and ultrasonic distance.

---

## 💻 Software Architecture

The software ecosystem spans micro-firmware, orchestrator backend services, and front-end user interfaces:

```text
ESP32 DevKit (C++ / Arduino) ──► REST / Status ──► Backend Gateway (Python/Express) ──► React + Tailwind UI
ESP32-CAM (C++ / PSRAM)     ──► MJPEG Stream ──► Stream Proxy (/api/bot1/stream) ──► Video Component
AI Service (FastAPI/YOLOv8)  ──► Detection API ──► Backend Gateway ───────────────► Safety Override
```

- **ESP32 Firmware**: Cooperative non-blocking multitasking loop using `millis()` timing routines.
- **ESP32-CAM Software**: High-throughput HTTP server listening on port 81 (`/stream`).
- **AI Detection System**: Python FastAPI service analyzing MJPEG stream frames using YOLOv8 bounding-box models and OpenCV distance calculation.
- **REST API**: HTTP endpoints (`/status`, `/control`, `/horn`) for state retrieval and action execution.
- **WebSocket / SSE**: Event-driven communication delivering push telemetry and status broadcasts to the dashboard.
- **React Application**: Component-based UI with Zustand state management and Tailwind CSS styling.

---

## 📟 Firmware Overview

The main sketch (`Hardware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino`) executes a single-file cooperative loop with zero blocking `delay()` calls:

```text
loop() Cycle:
 ├── 1. Parse NMEA GPS sentences from UART2 (HardwareSerial(2))
 ├── 2. Trigger HC-SR04 Ultrasonic pulse & measure echo duration (cm)
 ├── 3. Read 4x IR sensors & DHT environmental sensor
 ├── 4. Evaluate Haversine distance to geofence zone centers
 ├── 5. Execute speed throttling & horn blocking state checks
 ├── 6. Service non-blocking Buzzer state machine (tickBuzzer)
 ├── 7. Update I2C LCD local status display
 └── 8. Serve incoming HTTP web requests & POST telemetry to backend
```

### Geofence Zones

Geofences are hardcoded as coordinate and radius pairs:

```cpp
struct GeoZone {
  const char* name;
  double lat;
  double lon;
  double radiusMeters;
};

const GeoZone zones[] = {
  { "College Campus", 11.270545, 77.603135, 15.0 },
  { "Dispensary Quiet Zone", 11.269312, 77.603979, 15.0 }
};
```

### Speed Settings

| Constant | Value | Description |
| :--- | :---: | :--- |
| `SPEED_FULL` | `255` | 100% PWM duty cycle — normal operation outside zones |
| `SPEED_RESTRICTED` | `100` | ~39% PWM duty cycle — enforced inside geofence zones |
| `TURN_INNER_PWM` | `60` | Inner wheel group PWM during arc turns |

### Buzzer State Machine

| Mode | Pattern | Trigger Condition |
| :--- | :--- | :--- |
| `BZ_HONK` | Continuous ON | Horn button held (outside restricted zones) |
| `BZ_ENTRY` | 2 × 100ms beeps | Vehicle enters a restricted geofence zone |
| `BZ_EXIT` | 1 × 500ms beep | Vehicle exits a restricted geofence zone |
| `BZ_BLOCKED` | 3 × 50ms rapid beeps | Horn button pressed inside a restricted zone |

### Obstacle Detection Logic

- **Short-Range (IR)**: 4× IR sensors monitor immediate millimeter/centimeter perimeter clearances.
- **Medium-Range (Ultrasonic)**: HC-SR04 emits a 10 µs pulse on Trig (`GPIO15`). If calculated distance on Echo (`GPIO34`) is $< 20\text{ cm}$, the motor controller triggers an emergency brake and sounds alert beeps.

### Emergency Stop Logic

An emergency stop command (`cmd=stop`) sets LEDC PWM duty cycles on `GPIO32` (ENA) and `GPIO14` (ENB) to 0, stopping motor rotation instantly. Triggers include manual UI stop button press, keyboard `Space`, ultrasonic hazard $< 20\text{ cm}$, or AI vision hazard alert.

---

## 🤖 AI Detection System

The AI detection subsystem provides visual scene perception without burdening the ESP32 microcontrollers.

```text
ESP32-CAM (VGA MJPEG Stream) ──► Orchestrator Proxy ──► FastAPI AI Microservice ──► YOLOv8 & OpenCV Analytics
```

- **ESP32-CAM Integration**: Captures VGA (640×480) frames into 4MB PSRAM and serves MJPEG video over port 81 (`/stream`).
- **Live Streaming**: Proxy-routed via backend (`/api/bot1/stream`) to eliminate browser CORS/Mixed Content errors.
- **Obstacle/Collision Detection**: Planned YOLOv8 model detecting barriers, traffic cones, vehicles, and static obstacles.
- **Living-Person Detection**: Planned classification model identifying pedestrians and operators in quiet zones.
- **Detection Workflow**: Frame ingestion $\rightarrow$ YOLOv8 localization $\rightarrow$ OpenCV bounding box base distance estimation $\rightarrow$ Safety threshold check ($< 0.5\text{m}$).
- **System Response**: Sends `POST /control?cmd=stop` to ESP32 DevKit, logs alert event on dashboard, and displays visual bounding box overlays.

| Vision & AI Feature | Status | Technical Details |
| :--- | :---: | :--- |
| **ESP32-CAM Frame Capture** | ✅ Implemented | Functional firmware (`Vision_ESP32CAM.ino`) utilizing OV2640 & PSRAM. |
| **MJPEG Video Streaming** | ✅ Implemented | Streams live video over Wi-Fi on port 81. |
| **CORS Stream Proxying** | ✅ Implemented | Backend proxy endpoint (`/api/bot1/stream`) operational. |
| **YOLOv8 AI Inference Service** | 🟡 Planned Architecture | Microservice design documented in `SPECTRA_ADAPTATION_GUIDE.md`. |
| **Living-Person Detection** | 🟡 Planned Feature | Model classification weights for human detection. |
| **AI Emergency Auto-Braking** | 🟡 Planned Integration | Automated stop trigger dispatched upon distance breach $< 0.5\text{m}$. |

---

## 🧰 Hardware Components & Specifications

### Hardware Components

| Category | Component | Qty | Technical Role |
| :--- | :--- | :---: | :--- |
| Main Controller | **ESP32 DevKit** | 1 | Master MCU — Wi-Fi, GPS parsing, LEDC PWM, Buzzer, Web server |
| Vision Node | **ESP32-CAM (AI Thinker)** | 1 | Dedicated video streaming node with OV2640 camera & PSRAM |
| GPS Module | **NEO-6M GPS Module** | 1 | Satellite positioning acquisition over UART2 |
| Motor Driver | **L298N Motor Driver** | 1 | Dual H-bridge driver for 4WD motor speed & direction control |
| Drive Motors | **DC TT Gear Motors** | 4 | 3–6V DC gear motors driving 4WD wheels |
| Chassis | **4-Wheel Robotic Chassis** | 1 | Acrylic mechanical frame kit, wheels, and hardware mounts |
| Battery Supply | **3.7V 18650 Li-ion Cells** | 3 | Series battery configuration generating 11.1V nominal supply |
| Battery Holder | **3S Battery Holder** | 1 | Series battery enclosure with power leads |
| Master Switch | **SPDT Switch** | 1 | Single-Pole Double-Throw master power ON/OFF switch |
| Audio Alert | **Active 5V Buzzer** | 1 | Audio transducer for horn tones and state notifications |
| Horn Input | **Push Button** | 1 | Physical horn trigger input (`INPUT_PULLUP` on `GPIO4`) |
| Environment Sensor | **Temperature & Humidity Sensor** | 1 | Ambient environmental sensor (DHT11/DHT22) |
| Proximity Sensors | **4 × IR Sensors** | 4 | Short-range infrared reflective obstacle sensors |
| Range Sensor | **HC-SR04 Ultrasonic Sensor**| 1 | Non-contact distance measuring sensor (2 cm to 400 cm) |
| Local Display | **LCD Display + I2C Module** | 1 | 16×2 LCD with PCF8574 I2C module for local status |
| Camera Mount | **ESP32-CAM Holder** | 1 | Elevated forward-facing camera mounting bracket |
| Prototyping | **Mini Breadboard & Wires** | 1 kit | Prototyping breadboard, voltage dividers, and jumper wires |

### GPS Specifications

| Parameter | Specification / Value |
| :--- | :--- |
| **Module Type** | NEO-6M GPS Engine |
| **Communication Protocol** | NMEA 0183 over Hardware UART |
| **Baud Rate** | 9600 baud (default) |
| **Operating Voltage** | 3.3V DC (supplied from ESP32 DevKit `3V3` pin) |
| **Connected Pin** | ESP32 `GPIO16` (UART2 RX) |
| **Cold Start Fix Time** | 30–60 seconds outdoors |
| **Telemetry Output** | Latitude, Longitude, Altitude, Satellite Count, HDOP, Speed |

---

## ⚡ Power Supply Design

Power is supplied by three 3.7V 18650 Li-ion batteries in series (11.1V nominal, 12.6V fully charged):

```
[3x 3.7V Li-ion (11.1V)] ──► [SPDT Switch] ──► L298N 12V VCC Rail & 100µF Smoothing Cap
                                                    │
L298N 5V Regulated Output ──────────────────────────┼──► ESP32 DevKit Vin (5V)
                                                    ├──► ESP32-CAM 5V Pin
                                                    ├──► Active Buzzer VCC (5V)
                                                    ├──► HC-SR04 VCC (5V)
                                                    └──► LCD I2C VCC (5V)
                                                    │
ESP32 DevKit 3.3V Output Pin ───────────────────────┴──► NEO-6M GPS VCC (3.3V)
```

- **Motor Power Domain**: 11.1V rail connects directly to L298N 12V VCC. LEDC PWM duty cycle scales voltage delivered to the 3–6V TT gear motors (`SPEED_RESTRICTED = 100` $\approx 4.3\text{V}$; `SPEED_FULL = 255` $\approx 11.1\text{V}$ under motor load).
- **Logic Power Domain**: The onboard L298N 5V linear regulator steps down 11.1V to a regulated +5.0V rail, supplying ESP32 `Vin`, ESP32-CAM `5V`, HC-SR04 `VCC`, Active Buzzer, and LCD backlight.
- **Sensor Logic Domain**: ESP32 DevKit onboard regulator provides +3.3V output for the NEO-6M GPS.
- **Power Safety Rules**: Common GND plane maintained throughout. Direct 11.1V battery power is **never** applied directly to 3.3V/5V logic pins or TT motors without PWM regulation.

---

## 🔌 Circuit Design Summary

### Motor Wiring
- **Left Motors**: Front-Left (+) & Rear-Left (+) in parallel to L298N `OUT1`; (−) to `OUT2`.
- **Right Motors**: Front-Right (+) & Rear-Right (+) in parallel to L298N `OUT3`; (−) to `OUT4`.

### GPS Module Wiring
- `GPS VCC` $\rightarrow$ ESP32 `3V3` | `GPS GND` $\rightarrow$ System GND | `GPS TX` $\rightarrow$ ESP32 `GPIO16` (UART2 RX).

### IR Sensor Wiring
- `VCC` $\rightarrow$ 5V/3.3V | `GND` $\rightarrow$ GND | Outputs $\rightarrow$ ESP32 `GPIO13`, `GPIO12`, `GPIO18`, `GPIO19` (_Planned_).

### Ultrasonic Sensor Wiring
- `VCC` $\rightarrow$ L298N 5V Out | `GND` $\rightarrow$ GND | `Trig` $\rightarrow$ ESP32 `GPIO15` | `Echo` $\rightarrow$ 1kΩ/2kΩ voltage divider $\rightarrow$ ESP32 `GPIO34` (_Planned_).

### Temperature & Humidity Sensor Wiring
- `VCC` $\rightarrow$ 3.3V/5V | `GND` $\rightarrow$ GND | `Data` $\rightarrow$ ESP32 `GPIO2` (with 10kΩ pull-up) (_Planned_).

### LCD + I2C Wiring
- `VCC` $\rightarrow$ 5V Out | `GND` $\rightarrow$ GND | `SDA` $\rightarrow$ ESP32 `GPIO21` | `SCL` $\rightarrow$ ESP32 `GPIO22` (_Planned_).

### Buzzer Circuit
- Active Buzzer (+) $\rightarrow$ 5V Out | Buzzer (−) $\rightarrow$ BC547 Collector | BC547 Emitter $\rightarrow$ GND | BC547 Base $\rightarrow$ 1kΩ Resistor $\rightarrow$ ESP32 `GPIO5`.

### Horn Button
- Button Pin 1 $\rightarrow$ ESP32 `GPIO4` (`INPUT_PULLUP`) | Button Pin 2 $\rightarrow$ System GND.

### ESP32-CAM Connections
- `5V` $\rightarrow$ L298N 5V Out | `GND` $\rightarrow$ System GND | Wi-Fi streaming over port 81.

---

## 📍 Pin Configuration

| ESP32 GPIO | Connected Device | Terminal / Pin | Direction | Signal Type | Function / Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Vin` | L298N Driver | 5V Output Terminal | Input | Power | 5V Main Logic Power Input |
| `GND` | System Bus | Common Ground Bus | Power | Power | Common System Ground |
| `3V3` | NEO-6M GPS | VCC Pin | Output | Power | 3.3V Regulated Output |
| `GPIO16` | NEO-6M GPS | TX Pin | Input | Digital (UART2 RX) | NMEA GPS Data Ingest |
| `GPIO17` | Unused | RX Pin | Output | Digital (UART2 TX) | Unused |
| `GPIO27` | L298N Driver | IN1 Terminal | Output | Digital GPIO | Left Motors Forward Direction |
| `GPIO26` | L298N Driver | IN2 Terminal | Output | Digital GPIO | Left Motors Reverse Direction |
| `GPIO25` | L298N Driver | IN3 Terminal | Output | Digital GPIO | Right Motors Forward Direction |
| `GPIO33` | L298N Driver | IN4 Terminal | Output | Digital GPIO | Right Motor Group Reverse Direction |
| `GPIO32` | L298N Driver | ENA Terminal | Output | LEDC PWM | Left Motors Speed Control |
| `GPIO14` | L298N Driver | ENB Terminal | Output | LEDC PWM | Right Motors Speed Control |
| `GPIO4` | Push Button | Terminal 1 | Input | Digital (`INPUT_PULLUP`)| Physical Horn Trigger (Active LOW) |
| `GPIO5` | BC547 Base | 1kΩ Base Resistor | Output | Digital GPIO | Buzzer Driver Control |
| `GPIO15` | HC-SR04 Ultrasonic| Trig Pin | Output | Digital Pulse | 10 µs Pulse Trigger (_TBD / Planned_) |
| `GPIO34` | HC-SR04 Ultrasonic| Echo Pin (Divider) | Input | Digital Pulse (GPI) | Echo Timing Input (_TBD / Planned_) |
| `GPIO21` | LCD I2C Module | SDA Pin | Bidirectional | I2C Data | Local LCD Data (_TBD / Planned_) |
| `GPIO22` | LCD I2C Module | SCL Pin | Output | I2C Clock | Local LCD Clock (_TBD / Planned_) |
| `GPIO2` | DHT Sensor | Data Pin | Input | Single-Bus Digital | Temp/Humidity Data (_TBD / Planned_) |
| `GPIO13` | IR Sensor 1 | DOUT Pin | Input | Digital GPIO | Front-Left IR Sensor (_TBD / Planned_) |
| `GPIO12` | IR Sensor 2 | DOUT Pin | Input | Digital GPIO | Front-Right IR Sensor (_TBD / Planned_) |
| `GPIO18` | IR Sensor 3 | DOUT Pin | Input | Digital GPIO | Rear-Left IR Sensor (_TBD / Planned_) |
| `GPIO19` | IR Sensor 4 | DOUT Pin | Input | Digital GPIO | Rear-Right IR Sensor (_TBD / Planned_) |

---

## 🗺️ Geofencing Logic & Workflow

### Zone Definition
Geofences are hardcoded coordinate and radius structures:
```cpp
const GeoZone zones[] = {
  { "College",    11.270545164086142, 77.60313552867667, 15.0 },
  { "Dispensary", 11.269312544313157, 77.60397977509481, 15.0 }
};
```

### Distance Calculation
Distance is calculated using the **Haversine formula** via `TinyGPSPlus::distanceBetween()`:
$$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
$$c = 2 \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right),\quad d = R \cdot c$$

### Geofence Workflow

```mermaid
flowchart TD
    GPS_LOCK{"GPS Fix Valid?"} -->|Yes| HAVERSINE["Calculate Haversine Distance to Zones"]
    GPS_LOCK -->|No| UNKNOWN["Maintain Safe Mode + Show WAITING FOR FIX"]

    HAVERSINE --> CHECK_ZONE{"Distance ≤ 15m?"}

    CHECK_ZONE -->|Yes| IN_ZONE["Set PWM Cap = 100 (~39% Speed)\nHorn Blocked\nIf Entry → Play BZ_ENTRY (2 short beeps)"]
    CHECK_ZONE -->|No| OUT_ZONE["Set PWM Cap = 255 (100% Speed)\nHorn Allowed\nIf Exit → Play BZ_EXIT (1 long beep)"]
```

### Restricted-Zone Behavior
- Motor PWM automatically caps at `SPEED_RESTRICTED` (100).
- Physical push button and web horn triggers are blocked; blocked attempts play `BZ_BLOCKED` (3 rapid beeps).

### GPS-Loss Behavior
If GPS satellite signal is lost (`fix == false`), the system maintains its last known speed restriction mode and displays `WAITING FOR GPS FIX` on the dashboard.

---

## 🌐 Web Dashboard Features

### Dashboard
- **System Status Banner**: Color-coded indicator (🟢 `NORMAL OPERATION`, 🔴 `RESTRICTED ZONE`, ⚪ `WAITING FOR GPS FIX`).
- **Motor PWM Gauges**: Dual animated arc gauges rendering Left/Right PWM (0–255).
- **Geofence Proximity Meter**: Distance progress bar to nearest zone center.
- **Sensor Readouts**: Real-time display of latitude, longitude, satellite count, ultrasonic distance (cm), temperature/humidity, and uptime.
- **Horn & Mode Indicators**: Horn state (`ALLOWED` / `BLOCKED`) and operating mode (`GPS AUTO` / `MANUAL`).
- **Event Log Table**: Rolling 50-event timestamped log.

### Bot Control Page
- Full-screen touch D-Pad UI.
- Live video stream display.
- Emergency Stop action button.
- Keyboard binding helper bar.

---

## 🎮 Control Interface

### Touch Controls
Large touch targets optimized for mobile screens supporting hold-to-drive behavior.

### Keyboard Controls

| Key | Action | Motor Channel Behavior |
| :---: | :--- | :--- |
| `W` / `↑` | Forward | Both channels forward at `activePWM()` |
| `S` / `↓` | Reverse | Both channels reverse at `activePWM()` |
| `A` / `←` | Pivot Left | Left reverse, Right forward |
| `D` / `→` | Pivot Right | Left forward, Right reverse |
| `Space` | Emergency Stop | Cuts motor PWM to 0 immediately |
| `H` (hold) | Horn | Activates active buzzer (if outside restricted zone) |

### Motor Commands (`/control?cmd=`)
`forward`, `reverse`, `left`, `right`, `forward-left`, `forward-right`, `reverse-left`, `reverse-right`, `stop`.

---

## 🔌 API Endpoints

### Status API
- **Endpoint**: `GET /status`
- **Response**:
```json
{
  "lat": 11.270545,
  "lon": 77.603136,
  "fix": true,
  "sats": 7,
  "zone": "College",
  "inside": true,
  "dist": 8.2,
  "pwmL": 100,
  "pwmR": 100,
  "horn": "NOT PRESSED",
  "uptime": 45231,
  "manual": false,
  "dir": "FORWARD"
}
```

### Control API
- **Endpoint**: `GET /control?cmd=<cmd>`
- **Response**: `{ "status": "ok", "command": "forward" }`

### Horn API
- **Endpoint**: `GET /horn?state=on|off`
- **Response**: `{ "status": "ok", "horn": "on", "allowed": true }`

### WebSocket Communication
- **Endpoint**: `ws://<host>:<port>/ws/telemetry` (_Planned Architecture_) for bidirectional push telemetry.

---

## 🧪 Technology Stack

### Hardware Technologies
- Dual Xtensa LX6 ESP32 MCUs, OV2640 Camera, NEO-6M GPS, L298N H-Bridge, HC-SR04 Ultrasonic, DHT sensor, 3S Li-ion.

### Software Technologies
- C++ (Arduino Core $\ge 3.0.0$), Python 3.10, Flask 3.0 / Express 5, React 19, Tailwind CSS 4, OpenCV, YOLOv8.

### Libraries & Dependencies
- `WiFi.h`, `WebServer.h`, `TinyGPSPlus` (v1.0.3), `requests`, `Ultralytics`.

---

## 📁 Project Directory Structure

```text
ReckonBot/
├── app.py                      # Flask orchestrator & MJPEG stream proxy
├── requirements.txt            # Python dependencies
├── README.md                   # Complete unified documentation
├── SPECTRA_ADAPTATION_GUIDE.md # React + Express adaptation blueprint
├── Hardware/                   # Microcontroller firmware
│   ├── Drive_Geofence_ESP32/   # ESP32 DevKit firmware (GPS, L298N, Buzzer, PWM)
│   │   └── Drive_Geofence_ESP32.ino
│   └── Vision_ESP32CAM/        # ESP32-CAM firmware (PSRAM MJPEG stream)
│       └── Vision_ESP32CAM.ino
├── static/                     # Frontend static assets (CSS, JS modules)
├── templates/                  # Jinja2 HTML templates
└── Docs/                       # Detailed technical subsystem specifications
    ├── Hardware.md             # Hardware architecture & pinout guide
    ├── Web-application.md      # Web app architecture & REST/WS reference
    └── Ai-detection.md         # AI vision & detection design guide
```

---

## 🛠️ Installation & Setup

### Prerequisites
- Arduino IDE 2.x with ESP32 board package $\ge 3.0.0$.
- `TinyGPSPlus` library v1.0.3.
- Python 3.10+ installed.

### 1. Install Required Software
Install Arduino IDE 2.x and Python 3.10+.

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Clone the Repository
```bash
git clone https://github.com/Mekesh-Engineer/ReckonBot.git
cd ReckonBot
```

### 4. Configure the Project
Create `.env`:
```env
FLASK_APP=app.py
CAMERA_HOST=http://192.168.x.x:81/stream
CAMERA_PROXY_ENABLE=true
```

### 5. Configure Geofence Zones
Edit coordinates in `Hardware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino`:
```cpp
const GeoZone zones[] = {
  { "Zone1", 11.270545, 77.603135, 15.0 }
};
```

### 6. Configure Sensors and Hardware
Set Wi-Fi SSID and password in firmware files.

---

## 📤 Firmware Upload Instructions

1. Open `Hardware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino` in Arduino IDE.
2. Select Board: **ESP32 Dev Module**, Port: **COM* / /dev/ttyUSB***.
3. Upload sketch to ESP32 DevKit.
4. Open `Hardware/Vision_ESP32CAM/Vision_ESP32CAM.ino`, select Board: **AI Thinker ESP32-CAM**, upload sketch.

---

## ▶️ Running the Project

### Startup Sequence
1. Flip SPDT switch to ON.
2. Wait 30–60s for ESP32 Wi-Fi connection & GPS satellite fix.
3. Launch backend orchestrator:
```bash
flask run --host=0.0.0.0 --port=5000
```

### Accessing the Dashboard
Open browser to `http://localhost:5000`.

### Serial Monitor
Open Serial Monitor at **115200 baud** to view IP assigned by DHCP.

---

## 🧪 Testing & Validation

### Pre-Test Checklist
- [ ] Battery voltage $\ge 11.0\text{V}$.
- [ ] NEO-6M GPS blue LED blinking (fix acquired).
- [ ] ESP32-CAM stream accessible at port 81.
- [ ] Common GND plane verified across all components.

### Hardware Test Protocols
- Press physical horn button outside zone $\rightarrow$ continuous tone.
- Press physical horn button inside zone $\rightarrow$ 3 rapid warning beeps (`BZ_BLOCKED`).

### Software Test Protocols
- Verify `/status` endpoint returns JSON telemetry.

### AI Detection Tests
- Test stream proxy `/api/bot1/stream` frame delivery rate.

### Obstacle Detection Tests
- Place object $< 20\text{ cm}$ in front of HC-SR04 sensor $\rightarrow$ verify motor PWM drops to 0.

### Geofence Tests
- Carry robot across 15m zone boundary $\rightarrow$ verify PWM throttling (255 $\rightarrow$ 100) and entry beeps.

### Iterative Testing Workflow
`Flash Firmware` $\rightarrow$ `Verify Wi-Fi & GPS Lock` $\rightarrow$ `Drive Across Boundary` $\rightarrow$ `Record Trigger Distance` $\rightarrow$ `Tune Parameters`.

### Parameters to Tune
- Geofence radius (default 15m), restricted PWM (default 100), HC-SR04 threshold (default 20cm).

---

## 🩺 Troubleshooting Guide

### GPS Issues
- Move outdoors for clear sky view; verify $V_{CC} = 3.3\text{V}$ and `GPIO16` wiring.

### Motor Issues
- Verify L298N 12V VCC $\ge 11.0\text{V}$ and common GND.

### Geofence Issues
- Compare raw Haversine coordinates printed to Serial Monitor against Google Maps coordinates.

### Buzzer Issues
- Check BC547 transistor orientation (Emitter to GND, Base to 1kΩ resistor on `GPIO5`).

### IR Sensor Issues
- Adjust onboard potentiometer to calibrate infrared threshold.

### Ultrasonic Sensor Issues
- Verify voltage divider on Echo pin (`GPIO34`) and check 5V VCC supply.

### AI/Camera Issues
- Verify ESP32-CAM 5V power supply; direct stream at `http://<ip>:81/stream`.

### Wi-Fi Issues
- Confirm hotspot is **2.4 GHz** (ESP32 does not support 5 GHz).

### Dashboard Issues
- Verify host computer and ESP32 are on the same Wi-Fi subnet.

### Control Issues
- Ensure command parameter format matches `/control?cmd=<cmd>`.

---

## 🔮 Future Improvements / Roadmap

- Integration of YOLOv8 deep learning model microservice for human & obstacle classification.
- Interactive Leaflet.js map component on dashboard for live satellite vehicle tracking.
- Dynamic web-based geofence zone creation without firmware reflashing.
- Multi-bot fleet orchestrator supporting simultaneous tracking.

---

## 🤝 Contributing

Contributions are welcome! Fork the repository, create a feature branch (`git checkout -b feature/amazing-feature`), commit changes, and open a Pull Request.

### Development Guidelines
Follow C++ Arduino formatting standards and Python PEP8 style rules.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 👤 Author

**Mekesh Engineer** — GitHub: [@Mekesh-Engineer](https://github.com/Mekesh-Engineer)

---

## 📞 Contact

For inquiries or support, open an issue on the [GitHub Repository](https://github.com/Mekesh-Engineer/ReckonBot).

---

## ⭐ Acknowledgements

- Espressif Systems for ESP32 SDK and camera drivers.
- Mikal Hart for the `TinyGPSPlus` library.
- Ultralytics for YOLOv8 framework design.
