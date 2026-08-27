<p align="center">
  <img src="https://img.shields.io/badge/ReckonBot--V2X-Hardware%20Architecture-0052cc?style=for-the-badge&logo=robot&logoColor=white" alt="ReckonBot Hardware System Design" />
</p>

<h1 align="center">🚗 ReckonBot V2X — Hardware System Architecture & Interfacing Specification</h1>

<p align="center">
  <strong>Comprehensive Technical Specification &amp; Component Pinout Guide</strong><br/>
  Detailed component breakdown, dual-node pinout topology, power distribution network, and subsystem integration matrix based on <code>GeoPace.md</code>, <code>ReckonBot.md</code>, and project firmware specs.
</p>

> [!IMPORTANT]
> **Implementation Status**: This document represents the **Planned Architecture** and hardware specification. A review of the repository indicates that the actual hardware firmware (e.g., `Drive_Geofence_ESP32.ino`, `Vision_ESP32CAM.ino`) and associated code are currently **Missing** from the repository. All pin assignments and component integrations should be considered **Planned** or **TBD** until the firmware is implemented.

<p align="center">
  <img src="https://img.shields.io/badge/ESP32-DevKit-E7352C?style=flat-square&logo=espressif&logoColor=white" alt="ESP32 DevKit" />
  <img src="https://img.shields.io/badge/ESP32--CAM-AI%20Thinker-00599C?style=flat-square&logo=espressif&logoColor=white" alt="ESP32-CAM" />
  <img src="https://img.shields.io/badge/NEO--6M-GPS%20Module-4CAF50?style=flat-square&logo=satellite&logoColor=white" alt="GPS" />
  <img src="https://img.shields.io/badge/Ultrasonic-HC--SR04-blue?style=flat-square" alt="Ultrasonic" />
  <img src="https://img.shields.io/badge/L298N-Motor%20Driver-orange?style=flat-square" alt="L298N" />
  <img src="https://img.shields.io/badge/Power-11.1V%203S%20Li--ion-yellow?style=flat-square" alt="Power" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## 📋 Table of Contents

- [1. Executive System Overview](#1-executive-system-overview)
- [2. Component Roles and Purpose Matrix](#2-component-roles-and-purpose-matrix)
- [3. Core Hardware Functions](#3-core-hardware-functions)
- [4. Detailed Hardware Architecture & System Topology](#4-detailed-hardware-architecture--system-topology)
- [5. Power Supply & Distribution Network](#5-power-supply--distribution-network)
- [6. Complete Pinout & Connection Mapping](#6-complete-pinout--connection-mapping)
- [7. Subsystem Integration & Interfacing](#7-subsystem-integration--interfacing)
  - [7.1 Dual-Node Microcontroller Architecture (ESP32 DevKit & ESP32-CAM)](#71-dual-node-microcontroller-architecture-esp32-devkit--esp32-cam)
  - [7.2 Motor Driver & Propulsion Subsystem](#72-motor-driver--propulsion-subsystem)
  - [7.3 GPS Navigation & Geofencing Interfacing](#73-gps-navigation--geofencing-interfacing)
  - [7.4 Audio & Horn Alert Subsystem](#74-audio--horn-alert-subsystem)
  - [7.5 Vision & Video Streaming Subsystem](#75-vision--video-streaming-subsystem)
  - [7.6 Ultrasonic Range Sensing Subsystem](#76-ultrasonic-range-sensing-subsystem)
  - [7.7 Auxiliary Sensors & Local Display Interfacing](#77-auxiliary-sensors--local-display-interfacing)
- [8. Complete Operational Workflow](#8-complete-operational-workflow)
- [9. Discrepancy & Gap Analysis (Base Code vs. Specified Component List)](#9-discrepancy--gap-analysis-base-code-vs-specified-component-list)

---

## 1. Executive System Overview

The **ReckonBot V2X** hardware infrastructure is designed as an edge-computed dual-node mobile robotics platform. It integrates automated location-aware safety enforcement (GPS geofencing, automatic motor speed throttling, and hardware horn blocking) with real-time low-latency video acquisition, multi-tier obstacle detection (Ultrasonic range measurement, IR proximity, AI camera detection), environmental sensing, and local status display.

The system relies on a **decoupled dual-microcontroller design**:
1. **Main Controller (`ESP32 DevKit`)**: Processes real-time NMEA GPS sentences, calculates Haversine distance to restricted zones, manages non-blocking audio state patterns, generates dual-channel LEDC PWM motor signals, processes HC-SR04 ultrasonic range pulses and sensor telemetry, and transmits telemetry to the web orchestrator over 2.4 GHz Wi-Fi.
2. **Vision Node (`ESP32-CAM AI Thinker`)**: Dedicated high-framerate image acquisition module using direct-to-PSRAM frame buffering to stream video over Wi-Fi for remote monitoring and AI detection.

---

## 2. Component Roles and Purpose Matrix

| Category | Component | Technical Role & Function |
| :--- | :--- | :--- |
| **Main Controller** | **ESP32 DevKit** | Master MCU — Vehicle control, sensor processing, Wi-Fi communication, link to external web server, ultrasonic timing, and geofence evaluation. |
| **Vision** | **ESP32-CAM AI Thinker** | Vision Node — Live video capture, remote visual monitoring, scene observation, and AI-based collision, obstacle, and human detection. |
| **GPS** | **NEO-6M GPS Module** | Navigation Sensor — Real-time latitude/longitude acquisition, satellite count, GPS fix detection, geofencing, and real-time vehicle location sharing. |
| **Ultrasonic Ranging**| **Ultrasonic Sensor (HC-SR04)**| Medium-Range Distance Sensor — Non-contact distance measurement (2 cm to 400 cm), front collision prevention, and dynamic obstacle distance reporting in centimeters. |
| **Motor Control** | **L298N Motor Driver** | Dual H-Bridge Actuator — Dual-channel motor control, forward/reverse operation, differential steering, and PWM-based speed control. |
| **Drive System** | **2/4 × DC TT Gear Motors** | Propulsion — Vehicle propulsion, directional movement, and variable-speed operation. |
| **Chassis** | **4-Wheel Robotic Chassis** | Mechanical Platform — Frame for mounting motors, controller, sensors, battery, and electronic modules. |
| **Battery** | **3.7V 18650 Li-ion Cells (×3) + 3S Holder** | Power Bank — Portable power supply generating 11.1V nominal (12.6V max) series supply. |
| **Power Control** | **SPDT Switch** | Master Switch — Main physical power ON/OFF control interrupting the +11.1V battery rail. |
| **Audio Alert** | **Active 5V Buzzer** | Audio Output — Horn and warning indication (zone entry, zone exit, horn press, blocked horn attempts, obstacle warning beeps). |
| **Obstacle Detection** | **4 × IR Sensors** | Proximity Sensors — Short-range obstacle detection and proximity monitoring around the vehicle for safe navigation and correct position maintenance. |
| **Environment Sensing**| **Temperature & Humidity Sensor** | Environmental Sensor — Real-time environmental temperature and humidity monitoring. |
| **Local Display** | **LCD + I2C Module** | Local User Interface — Local display of vehicle status, GPS information, ultrasonic distance, sensor data, and system information. |
| **Mechanical Mounting**| **ESP32-CAM Holder** | Physical Mount — Secure positioning and mounting of the ESP32-CAM module at an elevated forward angle. |
| **Interconnection** | **Mini Breadboard + Wires** | Electrical Interconnects — Prototyping, component connection, voltage dividers, and signal/power routing. |

---

## 3. Core Hardware Functions

### 🚗 Vehicle Control
* Forward movement & Reverse movement
* Left pivot & Right pivot (differential steering)
* Forward-left movement & Forward-right movement (arc turning)
* Emergency stop (zero PWM cutoff upon manual request or ultrasonic obstacle threshold breach)
* Variable motor PWM control based on commands received from remote controller
* Differential motor speed control (`TURN_INNER_PWM = 60`)

### 📍 GPS & Geofencing
* Real-time GPS positioning & Latitude/longitude acquisition
* Satellite count monitoring & GPS fix detection
* Restricted-zone detection & Distance-to-zone calculation (Haversine formula)
* Zone entry and exit detection with automated speed throttling (255 → 100 PWM)
* Real-time vehicle location sharing with remote web server

### 📏 Ultrasonic Range & Obstacle Sensing
* High-precision non-contact distance measurement (2 cm to 400 cm)
* 10 µs trigger pulse timing and high-resolution microsecond echo duration calculation
* Automatic motor PWM cutoff / emergency auto-braking when front obstacle distance $< 20\text{ cm}$
* Real-time obstacle distance reporting (in cm) sent to web dashboard and local LCD

### 📷 Vision & AI Detection
* ESP32-CAM live video capture & MJPEG video streaming
* Remote visual inspection & Camera status monitoring
* AI-based collision and obstacle detection
* AI-based human / living-person detection

### 🚨 Safety & Protection
* Emergency stop execution (manual, geofence, ultrasonic $< 20\text{ cm}$, or AI vision trigger)
* Restricted-zone control & Horn suppression inside restricted zones
* Multi-tiered obstacle detection (IR short-range + Ultrasonic medium-range + AI Vision long-range)
* GPS-loss indication & Power ON/OFF control

### 🌡️ Sensor & System Monitoring
* Temperature & Humidity monitoring
* Ultrasonic obstacle distance monitoring (cm) & IR proximity status
* GPS position & Satellite count monitoring
* Motor PWM speed monitoring
* ESP32 main controller status & ESP32-CAM vision status monitoring

---

## 4. Detailed Hardware Architecture & System Topology

```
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

===================================================================================
                                SIGNAL INTERCONNECTIONS
===================================================================================

[NEO-6M GPS TX]  ────────► UART2 RX (GPIO16) ────────► [ESP32 DevKit]
[Push Button]    ────────► INPUT_PULLUP (GPIO4) ─────► [ESP32 DevKit]
[ESP32 DevKit]   ────────► GPIO5 ──► [1kΩ] ──► [BC547 Base] ──► [Buzzer (−)]

[ESP32 DevKit]   ────────► Trig Pin (GPIO15) ────────► [HC-SR04 Ultrasonic]
[HC-SR04 Echo]   ──► [1kΩ / 2kΩ Divider] ──► GPIO34 ──► [ESP32 DevKit]

[ESP32 DevKit] ─────── Direction Control Pins ───────► [L298N Driver]
   GPIO27  ──────────────────────────────────────────► IN1 (Left Forward)
   GPIO26  ──────────────────────────────────────────► IN2 (Left Reverse)
   GPIO25  ──────────────────────────────────────────► IN3 (Right Forward)
   GPIO33  ──────────────────────────────────────────► IN4 (Right Reverse)

[ESP32 DevKit] ─────── LEDC PWM Speed Control ───────► [L298N Driver]
   GPIO32  ──────────────────────────────────────────► ENA (Left Channel Speed)
   GPIO14  ──────────────────────────────────────────► ENB (Right Channel Speed)

[L298N OUT1/OUT2] ───────────────────────────────────► Front-Left & Rear-Left Motors (Parallel)
[L298N OUT3/OUT4] ───────────────────────────────────► Front-Right & Rear-Right Motors (Parallel)

[ESP32 DevKit I2C] ───── SCL (GPIO22) / SDA (GPIO21) ──► [LCD + I2C Backpack (PCF8574)]
[4x IR Sensors]   ───── Inputs (GPIO13, 12, 18, 19) ─► [ESP32 DevKit]
[Temp & Humidity] ───── Single-Bus (GPIO2 + 10kΩ) ──► [ESP32 DevKit]
```

---

## 5. Power Supply & Distribution Network

### Voltage Domain Matrix

| Component | Input Voltage | Power Source Terminal | Typical Current | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **L298N Motor Power** | 11.1V – 12.6V | 3S Li-ion Battery via SPDT Switch | 0.5A – 2.0A (under load) | Connected to L298N 12V VCC pin; protected by 100µF capacitor. |
| **DC TT Motors (×4)** | 11.1V (PWM scaled) | L298N OUT1–OUT4 Terminals | 150mA – 800mA per motor | Wired in left/right parallel pairs. |
| **L298N Internal Regulator** | 11.1V Input | Internal L298N step-down | — | Keep 5V jumper **installed** (active for $V_{IN} \le 12.6\text{V}$). |
| **ESP32 DevKit** | 5.0V DC | L298N 5V Regulated Out → ESP32 `Vin` | 160mA – 240mA (Wi-Fi ON) | Onboard regulator steps down 5V to 3.3V for Xtensa core. |
| **ESP32-CAM Node** | 5.0V DC | L298N 5V Regulated Out → ESP32-CAM `5V` | 180mA – 310mA (Streaming) | PSRAM and camera sensor require stable 5V rail. |
| **HC-SR04 Ultrasonic** | 5.0V DC | L298N 5V Regulated Out → `VCC` | 15mA (Active Ranging) | Echo 5V signal stepped down to 3.3V via 1kΩ/2kΩ voltage divider. |
| **Active 5V Buzzer** | 5.0V DC | L298N 5V Regulated Out | 30mA – 50mA | Positive pin to 5V rail; negative pin switched via BC547 NPN. |
| **NEO-6M GPS Module** | 3.3V DC | ESP32 DevKit `3V3` Output Pin | 35mA – 50mA | Powered from **3.3V**; 5V will damage NEO-6M logic. |
| **Horn Push Button** | 3.3V Logic | ESP32 DevKit `GPIO4` | < 1mA | Pulled UP internally (`INPUT_PULLUP`); shorts to GND on press. |
| **LCD Display + I2C** | 5.0V DC | L298N 5V Regulated Out | 20mA (Backlight ON) | PCF8574 I2C module connected to `GPIO21`/`GPIO22`. |
| **4 × IR Sensors** | 3.3V / 5.0V DC | L298N 5V or ESP32 3.3V Rail | 10mA – 20mA per sensor | Digital output pins connected to ESP32 DevKit GPIOs. |
| **DHT Temp & Humidity** | 3.3V / 5.0V DC | ESP32 3.3V or 5V Rail | 1mA – 2.5mA | Single-bus data pin with 10kΩ pull-up resistor. |

---

## 6. Complete Pinout & Connection Mapping

### ESP32 DevKit Master Controller Pinout Table

| ESP32 GPIO | Connected Device | Terminal / Pin | Direction | Signal Type | Function |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Vin` | L298N Driver | 5V Output Terminal | Input | Power | 5V Main Logic Power Supply Input |
| `GND` | System Bus | Common Ground | Power | Power | Common Ground Reference |
| `3V3` | NEO-6M GPS | VCC Pin | Output | Power | 3.3V Regulated Power Output |
| `GPIO16` | NEO-6M GPS | TX Pin | Input | Digital (UART2 RX) | NMEA 0183 Sentence Reception (9600 baud) |
| `GPIO17` | Unused | RX Pin (Optional) | Output | Digital (UART2 TX) | Unused (One-way GPS read) |
| `GPIO27` | L298N Driver | IN1 Terminal | Output | Digital GPIO | Left Motor Group Forward Control |
| `GPIO26` | L298N Driver | IN2 Terminal | Output | Digital GPIO | Left Motor Group Reverse Control |
| `GPIO25` | L298N Driver | IN3 Terminal | Output | Digital GPIO | Right Motor Group Forward Control |
| `GPIO33` | L298N Driver | IN4 Terminal | Output | Digital GPIO | Right Motor Group Reverse Control |
| `GPIO32` | L298N Driver | ENA Terminal | Output | LEDC PWM | Left Motor Group Speed (0–255 duty cycle) |
| `GPIO14` | L298N Driver | ENB Terminal | Output | LEDC PWM | Right Motor Group Speed (0–255 duty cycle) |
| `GPIO4` | Push Button | Pin 1 (Pin 2 to GND)| Input | Digital (`INPUT_PULLUP`)| Horn Trigger Input (Active LOW) |
| `GPIO5` | BC547 Base | 1kΩ Resistor Base | Output | Digital GPIO | Audio Buzzer Driver Control Signal |
| `GPIO15` | HC-SR04 Ultrasonic| Trig Pin | Output | Digital Pulse | 10 µs Ultrasonic Pulse Trigger (*Planned*) |
| `GPIO34` | HC-SR04 Ultrasonic| Echo Pin (Divider) | Input | Digital Pulse (GPI) | Echo Duration Timing Input (*Planned*) |
| `GPIO21` | LCD I2C Module | SDA Pin | Bidirectional | I2C Data | Local LCD Display I2C Data Line (*Planned*) |
| `GPIO22` | LCD I2C Module | SCL Pin | Output | I2C Clock | Local LCD Display I2C Clock Line (*Planned*) |
| `GPIO2` | DHT Sensor | Data Pin | Input | Single-Bus Digital | Temperature & Humidity Sensor Data (*Planned*) |
| `GPIO13` | IR Sensor 1 | DOUT Pin | Input | Digital GPIO | Front-Left Proximity Sensor (*Planned*) |
| `GPIO12` | IR Sensor 2 | DOUT Pin | Input | Digital GPIO | Front-Right Proximity Sensor (*Planned*) |
| `GPIO18` | IR Sensor 3 | DOUT Pin | Input | Digital GPIO | Rear-Left Proximity Sensor (*Planned*) |
| `GPIO19` | IR Sensor 4 | DOUT Pin | Input | Digital GPIO | Rear-Right Proximity Sensor (*Planned*) |

---

## 7. Subsystem Integration & Interfacing

### 7.1 Dual-Node Microcontroller Architecture (ESP32 DevKit & ESP32-CAM)
* **ESP32 DevKit**: Master drive controller running non-blocking loop handling GPS parsing, geofencing, LEDC PWM, HC-SR04 ultrasonic range measurement, buzzer state machine, sensor monitoring, and Wi-Fi web serving.
* **ESP32-CAM Node**: Dedicated vision node with OV2640 camera and PSRAM buffering MJPEG stream over Wi-Fi on port 81 (`http://<esp32-cam-ip>:81/stream`).

### 7.2 Motor Driver & Propulsion Subsystem
* **Parallel 4WD Wiring**: Left front and rear motors connected in parallel to Channel A (`OUT1`/`OUT2`); right front and rear motors in parallel to Channel B (`OUT3`/`OUT4`).
* **Differential Speed Control**: Independent PWM on ENA (`GPIO32`) and ENB (`GPIO14`). Pivot turns reverse one side; arc turns reduce inner wheel PWM (`TURN_INNER_PWM = 60`).

### 7.3 GPS Navigation & Geofencing Interfacing
* **UART2 GPS**: Connected to `GPIO16` at 9600 baud. Parsed via `TinyGPSPlus`.
* **Geofence Engine**: Haversine distance evaluated every 500 ms. Inside zone (≤ 15m), PWM drops to 100 (~39%), and horn is disabled.

### 7.4 Audio & Horn Alert Subsystem
* **Transistor Switch**: GPIO5 drives BC547 base through a 1kΩ resistor to power active 5V buzzer.
* **Alert Patterns**: `BZ_HONK` (continuous), `BZ_ENTRY` (2 short beeps), `BZ_EXIT` (1 long beep), `BZ_BLOCKED` (3 rapid beeps).

### 7.5 Vision & Video Streaming Subsystem
* **Camera Sensor**: OV2640 VGA (640×480) direct-to-PSRAM buffering.
* **CORS Proxy**: Orchestrator backend proxies camera stream via `/api/bot1/stream`.

### 7.6 Ultrasonic Range Sensing Subsystem
* **Sensor Operating Principle**: The HC-SR04 sensor emits an 8-cycle burst of ultrasound at 40 kHz when triggered by a 10 µs HIGH pulse on `GPIO15`. The module sets the Echo pin HIGH for the duration taken by the sound wave to bounce off an obstacle and return.
* **Timing & Calculation**: The ESP32 DevKit measures Echo pulse width on `GPIO34` using microsecond timer routines:
$$\text{Distance (cm)} = \frac{\text{Echo Pulse Duration (µs)}}{58}$$
* **Multi-Tier Safety Matrix**:
  * **Short-Range (0 – 5 cm)**: 4× IR Reflective Sensors provide immediate physical proximity/alignment detection.
  * **Medium-Range (2 cm – 400 cm)**: HC-SR04 Ultrasonic sensor provides continuous forward distance measurement. If distance drops below **20 cm**, the ESP32 DevKit cuts motor PWM to 0 (emergency auto-brake) and triggers warning beeps.
  * **Long-Range Vision**: AI camera stream detects objects and pedestrians visually across the wider field of view.

### 7.7 Auxiliary Sensors & Local Display Interfacing
* **LCD Display + I2C Backpack**: Connected to I2C pins (`GPIO21` SDA, `GPIO22` SCL) to display vehicle status, GPS coords, ultrasonic distance (cm), and IP address.
* **4 × IR Reflective Sensors**: Placed around vehicle perimeter (`GPIO13, 12, 18, 19`) for short-range proximity monitoring and position alignment.
* **Temperature & Humidity Sensor**: Single-bus sensor (`GPIO2` with 10kΩ pull-up) for ambient environmental tracking.

---

## 8. Complete Operational Workflow

```mermaid
flowchart TD
    POWER_ON(["⚡ SPDT Power Switch Turned ON"]) --> POWER_DIST["Power Rail Initialization\nBattery: 11.1V → L298N 12V VCC\nL298N Regulator: 5V Out → ESP32 DevKit Vin, ESP32-CAM 5V, HC-SR04 5V, Buzzer VCC, LCD 5V\nESP32 3V3 Out → NEO-6M GPS VCC, Sensors"]
    
    POWER_DIST --> MCU_BOOT["ESP32 DevKit & ESP32-CAM Boot\nWi-Fi STA mode connects to 2.4GHz Hotspot"]
    
    MCU_BOOT --> CAM_READY["📹 ESP32-CAM starts MJPEG Stream on Port 81"]
    MCU_BOOT --> DRIVE_READY["⚙️ ESP32 DevKit initializes UART2 (GPIO16), LEDC PWM, HC-SR04, I2C LCD & Sensors"]
    
    DRIVE_READY --> MAIN_LOOP["loop() Master Cycle"]
    
    MAIN_LOOP --> READ_GPS["1. Parse NMEA sentence from GPS UART2"]
    MAIN_LOOP --> READ_ULTRASONIC["2. Measure HC-SR04 Ultrasonic Distance (cm)"]
    MAIN_LOOP --> READ_SENSORS["3. Read 4x IR Sensors & DHT Temp/Humidity"]
    MAIN_LOOP --> READ_HORN["4. Read Horn Button (GPIO4) & Web Commands"]
    MAIN_LOOP --> TICK_BUZZER["5. Service non-blocking Buzzer State Machine"]
    MAIN_LOOP --> UPDATE_LCD["6. Update I2C LCD Local Display"]
    MAIN_LOOP --> WEB_SERVER["7. Handle Web Server requests & Telemetry POST"]
    
    READ_ULTRASONIC --> CHECK_ULTRASONIC{"Obstacle Distance\n< 20 cm?"}
    
    CHECK_ULTRASONIC -->|Yes (Obstacle Hazard)| CRITICAL_BRAKE["🚨 Emergency Auto-Brake (Set PWM = 0)\nTrigger Rapid Alert Beep"]
    CHECK_ULTRASONIC -->|No| CHECK_FIX
    
    READ_GPS --> CHECK_FIX{"GPS Satellite\nFix Valid?"}
    
    CHECK_FIX -->|No| UNKNOWN_ZONE["Maintain last speed state\nDashboard / LCD: WAITING FOR GPS FIX"]
    CHECK_FIX -->|Yes| GEOFENCE_CALC["Calculate Haversine Distance to Geofence Zones"]
    
    GEOFENCE_CALC --> ZONE_EVAL{"Distance ≤ 15m\n(Inside Zone?)"}
    
    ZONE_EVAL -->|Yes (Inside Zone)| RESTRICTED_STATE["Set PWM Capped = 100 (~39% Speed)\nHorn Blocked\nIf Entry Transition → Trigger BZ_ENTRY (2 short beeps)"]
    ZONE_EVAL -->|No (Outside Zone)| NORMAL_STATE["Set PWM Capped = 255 (100% Full Speed)\nHorn Allowed\nIf Exit Transition → Trigger BZ_EXIT (1 long beep)"]
    
    CRITICAL_BRAKE --> APPLY_MOTORS["Apply LEDC PWM to GPIO32 (ENA) & GPIO14 (ENB)"]
    RESTRICTED_STATE --> APPLY_MOTORS
    NORMAL_STATE --> APPLY_MOTORS
    UNKNOWN_ZONE --> APPLY_MOTORS
    
    APPLY_MOTORS --> MAIN_LOOP
```

---

## 9. Discrepancy & Gap Analysis (Base Code vs. Specified Component List)

| Component | Firmware Status in Base Repository | Technical Gap / Planned Assignment |
| :--- | :--- | :--- |
| **ESP32 DevKit** | ❌ **Missing** | Firmware (`Drive_Geofence_ESP32.ino`) is missing from the repository. Pinout is **Planned**. |
| **ESP32-CAM (AI Thinker)** | ❌ **Missing** | Firmware (`Vision_ESP32CAM.ino`) is missing from the repository. |
| **NEO-6M GPS Module** | ❌ **Missing** | Code to parse UART2 RX (`GPIO16`) is missing. |
| **HC-SR04 Ultrasonic Sensor** | 🟡 **Hardware Planned** | Integrated into hardware architecture specs. Planned pin assignment: `GPIO15` (Trig), `GPIO34` (Echo). |
| **L298N Motor Driver** | ❌ **Missing** | Motor control code is missing. Pins `GPIO27/26/25/33` & `GPIO32/14` are **Planned**. |
| **DC TT Gear Motors (×4)** | ❌ **Missing** | Physical wiring integration is **Planned**. |
| **4-Wheel Chassis & Battery** | ❌ **Missing** | Physical implementation is **Planned**. |
| **Active 5V Buzzer** | ❌ **Missing** | Buzzer state machine code is missing. Pin `GPIO5` is **Planned**. |
| **Temperature & Humidity Sensor** | 🟡 **Hardware Planned** | Planned pin assignment: `GPIO2` (single-bus with 10kΩ pull-up). |
| **4 × IR Sensors** | 🟡 **Hardware Planned** | Planned pin assignments: `GPIO13`, `GPIO12`, `GPIO18`, `GPIO19`. |
| **LCD Display + I2C Module** | 🟡 **Roadmap Feature** | Planned I2C pins: `GPIO21` (SDA), `GPIO22` (SCL). |
| **ESP32-CAM Robotic Holder** | 🟡 **Planned** | Physical bracket installation is **Planned**. |
