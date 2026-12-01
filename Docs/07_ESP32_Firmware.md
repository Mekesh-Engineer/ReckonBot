# 07. ESP32 Firmware

## 1. Executive Summary

This document specifies the embedded C++ firmware architecture for the master **ESP32 DevKit** drive controller. It details the non-blocking cooperative execution loop, interrupt-safe peripheral handling, LEDC PWM motor generation, UART2 NMEA GPS parsing, Haversine geofence calculations, ultrasonic echo timing, buzzer state machine routines, and embedded HTTP server endpoints.

---

## 2. Firmware Architecture & Source Organization

The main sketch (`Hardware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino`) operates as a single-thread cooperative scheduler using `millis()` timing routines with zero blocking `delay()` invocations.

```text
Drive_Geofence_ESP32/
├── Drive_Geofence_ESP32.ino        # Main cooperative loop and setup
├── config.h                        # Pin definitions, geofences, Wi-Fi credentials
├── motor_driver.h / .cpp           # LEDC PWM channel mapping and direction control
├── gps_geofence.h / .cpp           # TinyGPSPlus UART2 reading and Haversine math
├── buzzer_fsm.h / .cpp             # Non-blocking audio alert state machine
├── ultrasonic.h / .cpp             # 10 µs pulse generator and microsecond echo timer
└── web_reporter.h / .cpp           # Embedded REST API handlers & telemetry JSON builder
```

---

## 3. Cooperative Execution Loop Lifecycle

```text
void loop() {
  1. parseGPS();          // Ingest available NMEA bytes from HardwareSerial(2)
  2. tickSensors();        // Non-blocking trigger & measurement of HC-SR04 / DHT
  3. evaluateGeofence();   // Haversine distance computation & zone status update
  4. enforceSafety();      // Check ultrasonic distance (<20cm auto-brake) & speed caps
  5. tickBuzzer();         // Service audio alert state machine transitions
  6. updateLocalLCD();     // Refresh 16x2 LCD status display every 1000ms
  7. server.handleClient();// Process incoming REST API control requests
  8. dispatchTelemetry();  // POST telemetry JSON to backend gateway every 500ms
}
```

---

## 4. Subsystem Implementations

### 4.1 GPS Ingestion & Haversine Distance Engine

```cpp
#include <TinyGPSPlus.h>
#include <HardwareSerial.h>

TinyGPSPlus gps;
HardwareSerial gpsSerial(2); // UART2: RX = GPIO16

struct GeoZone {
  const char* name;
  double lat;
  double lon;
  double radiusMeters;
};

const GeoZone zones[] = {
  { "College Campus", 11.270545164086142, 77.60313552867667, 15.0 },
  { "Dispensary Quiet Zone", 11.269312544313157, 77.60397977509481, 15.0 }
};

void evaluateGeofence() {
  if (!gps.location.isValid()) {
    status.hasFix = false;
    return;
  }
  status.hasFix = true;
  status.lat = gps.location.lat();
  status.lon = gps.location.lng();

  bool previouslyInside = status.insideZone;
  status.insideZone = false;
  status.minDistance = 999999.0;

  for (const auto& zone : zones) {
    double d = TinyGPSPlus::distanceBetween(status.lat, status.lon, zone.lat, zone.lon);
    if (d < status.minDistance) {
      status.minDistance = d;
      status.currentZoneName = zone.name;
    }
    if (d <= zone.radiusMeters) {
      status.insideZone = true;
    }
  }

  // State Transition Audio Alerts
  if (status.insideZone && !previouslyInside) {
    triggerBuzzerPattern(BZ_ENTRY); // 2 short beeps
  } else if (!status.insideZone && previouslyInside) {
    triggerBuzzerPattern(BZ_EXIT);  // 1 long beep
  }
}
```

---

### 4.2 LEDC PWM Motor Modulation

The ESP32 LEDC peripheral generates hardware PWM on `GPIO32` (Channel 0) and `GPIO14` (Channel 1):

```cpp
const int PWM_FREQ = 1000;       // 1 kHz PWM Frequency
const int PWM_RES  = 8;          // 8-bit resolution (0–255 duty cycle)
const int CH_LEFT  = 0;
const int CH_RIGHT = 1;

void initMotors() {
  ledcSetup(CH_LEFT, PWM_FREQ, PWM_RES);
  ledcSetup(CH_RIGHT, PWM_FREQ, PWM_RES);
  ledcAttachPin(32, CH_LEFT);     // ENA
  ledcAttachPin(14, CH_RIGHT);    // ENB

  pinMode(27, OUTPUT); // IN1
  pinMode(26, OUTPUT); // IN2
  pinMode(25, OUTPUT); // IN3
  pinMode(33, OUTPUT); // IN4
}

int activePWM() {
  return status.insideZone ? SPEED_RESTRICTED : SPEED_FULL;
}

void setMotorSpeed(int leftPwm, int rightPwm) {
  ledcWrite(CH_LEFT, constrain(leftPwm, 0, 255));
  ledcWrite(CH_RIGHT, constrain(rightPwm, 0, 255));
}
```

---

### 4.3 Ultrasonic Timing & Auto-Braking

```cpp
#define TRIG_PIN 15
#define ECHO_PIN 34

float measureDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, 25000); // 25ms timeout
  if (duration == 0) return 400.0;
  return duration / 58.0; // Distance in cm
}

void enforceSafety() {
  float distanceCm = measureDistance();
  status.ultrasonicCm = distanceCm;

  if (distanceCm < 20.0 && status.currentDirection != DIR_STOP) {
    // Critical Proximity Hazard: Emergency Auto-Brake
    setMotorDirection(DIR_STOP);
    setMotorSpeed(0, 0);
    triggerBuzzerPattern(BZ_BLOCKED);
  }
}
```

---

### 4.4 Non-Blocking Buzzer State Machine

```cpp
enum BuzzerMode { BZ_IDLE, BZ_HONK, BZ_ENTRY, BZ_EXIT, BZ_BLOCKED };
BuzzerMode bzMode = BZ_IDLE;
unsigned long bzTimestamp = 0;
int bzStep = 0;

void tickBuzzer() {
  unsigned long now = millis();
  switch (bzMode) {
    case BZ_ENTRY: // 2 x 100ms beeps (ON 100ms -> OFF 100ms -> ON 100ms -> OFF)
      if (bzStep == 0) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 1 && now - bzTimestamp >= 100) { digitalWrite(5, LOW); bzTimestamp = now; bzStep++; }
      else if (bzStep == 2 && now - bzTimestamp >= 100) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 3 && now - bzTimestamp >= 100) { digitalWrite(5, LOW); bzMode = BZ_IDLE; bzStep = 0; }
      break;

    case BZ_EXIT: // 1 x 500ms beep
      if (bzStep == 0) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 1 && now - bzTimestamp >= 500) { digitalWrite(5, LOW); bzMode = BZ_IDLE; bzStep = 0; }
      break;

    case BZ_BLOCKED: // 3 x 50ms rapid beeps
      if (bzStep % 2 == 0 && now - bzTimestamp >= 50) {
        digitalWrite(5, HIGH); bzTimestamp = now; bzStep++;
      } else if (bzStep % 2 == 1 && now - bzTimestamp >= 50) {
        digitalWrite(5, LOW); bzTimestamp = now; bzStep++;
        if (bzStep >= 6) { bzMode = BZ_IDLE; bzStep = 0; }
      }
      break;

    case BZ_HONK:
      digitalWrite(5, HIGH);
      break;

    case BZ_IDLE:
    default:
      digitalWrite(5, LOW);
      break;
  }
}
```

Viewed 05_System_Architecture.md:1-112
Viewed 06_Hardware_Architecture.md:1-142
Viewed 07_ESP32_Firmware.md:1-220
Viewed 08_ESP32_CAM.md:1-130
Viewed 09_Sensors_and_Motor_Control.md:1-109
Viewed 10_AI_Architecture.md:1-225
Viewed 16_API_Contract.md:1-174

# Technical Specification: ESP32 AI Bot Firmware, Workflow & Integration

**Primary Reference Document:** [`07_ESP32_Firmware.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md)  
**Supporting Documentation:** [`05_System_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md), [`06_Hardware_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md), [`08_ESP32_CAM.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/08_ESP32_CAM.md), [`09_Sensors_and_Motor_Control.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/09_Sensors_and_Motor_Control.md), [`10_AI_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md), and [`16_API_Contract.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md).

---

## 1. Complete ESP32 Firmware Architecture & Code Structure

The **ReckonBot V2X (GeoPace Edition)** master drive MCU operates on an **Asymmetric Dual-Core FreeRTOS Partitioning Model** on an ESP32-WROOM-32 / ESP32-WROOM-DA (240 MHz dual Xtensa LX6 cores).

```
========================================================================================================
                                    DUAL-CORE FREERTOS ARCHITECTURE
========================================================================================================

                 CORE 1 (Priority: HIGH)                           CORE 0 (Priority: NORMAL/LOW)
       Hard Real-Time Control Loop (Loop Freq: >200 Hz)          Network & Background Sensor Tasks
  +------------------------------------------------------+  +-----------------------------------------+
  |                                                      |  |                                         |
  |  1. Bluetooth Classic SPP Stream Ingestion (<0.5ms)  |  |  1. HTTP Web Server (server.handleClient)|
  |     - Non-blocking ring buffer read                  |  |     - Dedicated background task         |
  |     - Instant single-char / framed parsing           |  |                                         |
  |                                                      |  |  2. Wi-Fi Reconnect & Network Stack     |
  |  2. Real-Time Safety & E-Stop Layer (<0.1ms)         |  |     - Non-disruptive background state   |
  |     - Dead-man watchdog check (350ms)                |  |                                         |
  |     - Obstacle collision auto-brake check            |  |  3. NEO-6M GPS UART & Geofence Math     |
  |                                                      |  |     - Haversine trigonometry on Core 0  |
  |  3. Motor LEDC PWM Controller Output (<0.1ms)        |  |                                         |
  |     - Shoot-through transient protection             |  |  4. Environmental & Background ADC      |
  |     - Direct hardware register writes                |  |     - DHT11 / DHT22 readings (every 2.5s|
  |                                                      |  |     - Battery voltage averaging         |
  |  4. Hardware Proximity Interrupts (<0.5ms)           |  |                                         |
  |     - IR active LOW detectors                        |  |  5. Telemetry Push to Cloud Gateway     |
  |     - Fast ultrasonic distance evaluation            |  |     - HTTP POST /telemetry (every 1.0s) |
  |                                                      |  +--------------------+--------------------+
  +--------------------------+---------------------------+                       |
                             |                                                   |
                             +-------------------+-------------------------------+
                                                 |
                                                 v
                               +-----------------------------------+
                               |  Thread-Safe Mutex / Queue Buffer |
                               +-----------------------------------+
```

### Module Breakdown

- **Core 1 (Real-Time Control Loop @ >200 Hz):**
  - Hardware interrupt service routines and high-frequency control loops.
  - Direct execution of motor PWM registers (LEDC peripheral).
  - Fast microsecond-level ultrasonic proximity checks & IR boundary triggers.
  - Bluetooth Classic SPP serial stream parsing (`SerialBT`).
  - Safety dead-man watchdog timer monitoring.
- **Core 0 (Background Network & Sensor Processing @ Priority 1):**
  - TCP/IP network stack handling and Wi-Fi state machine.
  - Embedded HTTP REST Web Server (`WebServer` library).
  - Outbound JSON telemetry worker (HTTP Client pushing to Cloud Gateway).
  - u-blox NEO-6M NMEA sentence ingestion and Haversine trigonometric distance solver.
  - Low-frequency sensors (DHT11/DHT22 ambient temperature/humidity, Battery ADC resistor ladder filter).
  - Dynamic NVS (Non-Volatile Storage) Geofence synchronization.

---

## 2. End-to-End Code Execution & Workflow

```mermaid
flowchart TD
    subgraph Boot [1. Boot & Power-On]
        P0[Power Applied 11.1V Rail] --> P1[Disable Brownout Suppressor & Set CPU to 240MHz]
        P1 --> P2[Initialize GPIOs, LEDC PWM, Mutex & NVS]
        P2 --> P3[Initialize Bluetooth Classic SPP 'ReckonBot']
        P3 --> P4[Attempt Asynchronous Wi-Fi Association 2000ms]
        P4 --> P5[Launch Core 0 FreeRTOS Worker Tasks]
    end

    subgraph Core1 [2. Core 1 Hard Real-Time Loop >200Hz]
        L0[Loop Start: Record Timestamp] --> L1[Process Bluetooth SPP Stream]
        L1 --> L2{Dead-Man Watchdog Exceeded?}
        L2 -- Yes (>350ms) --> L3[Auto-Brake: Stop Motors & Set Stop Reason]
        L2 -- No --> L4[Sample HC-SR04 & IR Proximity Sensors]
        L3 --> L4
        L4 --> L5{Safety Hazard Detected?}
        L5 -- Obstacle < 20cm --> L6[Emergency Halt + Trigger Alert Buzzer]
        L5 -- Path Clear --> L7[LEDC PWM Drive Execution with Speed Cap]
        L6 --> L8[Service Buzzer FSM Transitions]
        L7 --> L8
        L8 --> L9[Record Execution Latency & Loop End]
    end

    subgraph Core0 [3. Core 0 Background Worker Tasks]
        T1[Task: HTTP Web Server] --> T1_1[Process Inbound REST: /control, /status, /horn]
        T2[Task: GPS & Sensors] --> T2_1[Ingest NMEA Sentences & Calculate Haversine Distance]
        T2_1 --> T2_2[Sample DHT Ambient & Battery ADC Every 1-2.5s]
        T3[Task: Telemetry Dispatch] --> T3_1[Push JSON Snapshot to Gateway at 1Hz]
    end

    Boot --> Core1
    Boot --> Core0
```

---

## 3. Boot, Initialization, Configuration & Startup Processes

```text
Time (ms)  Boot Phase Event Breakdown
0 ms       ┌─ CPU Reset Vector: ESP-IDF Bootloader validates flash partitions (Huge APP 3MB)
10 ms      ├─ RTC Brownout Detector disabled (WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0))
15 ms      ├─ Set Core Clock to 240 MHz (setCpuFrequencyMhz(240))
25 ms      ├─ Serial0 initialized at 115200 baud; UART2 (GPS) initialized at 9600 baud (GPIO16/17)
35 ms      ├─ FreeRTOS Mutex instantiated (botStateMutex = xSemaphoreCreateMutex())
45 ms      ├─ GPIO PinModes configured; L298N LEDC PWM attached to GPIO32/14 (1 kHz, 8-bit resolution)
55 ms      ├─ Motors halted (PWM = 0); Buzzer set LOW; Headlights set LOW
65 ms      ├─ Preferences initialized: Load Geofence zones from NVS ('reckon_geo')
80 ms      ├─ Bluetooth Classic SPP started (SerialBT.begin("ReckonBot"))
90 ms      ├─ Wi-Fi station mode configured (WiFi.begin(SSID, PASS), no sleep, 19.5 dBm TX power)
2090 ms    ├─ Wi-Fi Status evaluation:
           │  ├─ If WL_CONNECTED: Start REST Server (Port 80) & ArduinoOTA
           │  └─ If Failed: Log standalone mode; keep BT SPP active without blocking
2100 ms    └─ Spawn FreeRTOS background tasks on Core 0:
              ├─ Task "HttpServerTask" (Stack: 4096 bytes, Priority 1, Core 0)
              ├─ Task "BgSensorTask"   (Stack: 3072 bytes, Priority 1, Core 0)
              └─ Task "TelemetryWorker" (Stack: 4096 bytes, Priority 1, Core 0)
```

---

## 4. Hardware, GPIO, Sensors, Motors & Actuators Integration

### Complete Master GPIO Allocation Matrix

| Pin Identifier | Connected Hardware        | Direction | Voltage Level | Electrical Signal Type | Subsystem / Functionality                             |
| :------------- | :------------------------ | :-------: | :-----------: | :--------------------- | :---------------------------------------------------- |
| **`Vin`**      | L298N 5V Regulator Pin    |   Input   |   +5.0V DC    | Power                  | Primary 5V logic supply from 3S Li-ion battery rail   |
| **`GND`**      | System Common Ground      |     —     |     0.0V      | Ground Plane           | Common reference bus for all actuators and sensors    |
| **`3V3`**      | u-blox NEO-6M GPS VCC     |  Output   |   +3.3V DC    | Power                  | Dedicated 3.3V regulated power rail (< 50 mA)         |
| **`GPIO16`**   | NEO-6M GPS TX Pin         |   Input   |  3.3V Logic   | Digital (UART2 RX)     | NMEA-0183 standard sentence stream (9600 baud)        |
| **`GPIO17`**   | Unused / Spare            |  Output   |  3.3V Logic   | Digital (UART2 TX)     | Unused (GPS is unidirectional RX stream)              |
| **`GPIO27`**   | L298N Driver `IN1`        |  Output   |  3.3V Logic   | Digital Output         | Left Motors Forward Direction Logic                   |
| **`GPIO26`**   | L298N Driver `IN2`        |  Output   |  3.3V Logic   | Digital Output         | Left Motors Reverse Direction Logic                   |
| **`GPIO25`**   | L298N Driver `IN3`        |  Output   |  3.3V Logic   | Digital Output         | Right Motors Forward Direction Logic                  |
| **`GPIO33`**   | L298N Driver `IN4`        |  Output   |  3.3V Logic   | Digital Output         | Right Motors Reverse Direction Logic                  |
| **`GPIO32`**   | L298N Driver `ENA`        |  Output   |  3.3V Logic   | LEDC PWM (Ch 0)        | Left Motor Group Speed Modulation (0–255 duty cycle)  |
| **`GPIO14`**   | L298N Driver `ENB`        |  Output   |  3.3V Logic   | LEDC PWM (Ch 1)        | Right Motor Group Speed Modulation (0–255 duty cycle) |
| **`GPIO15`**   | HC-SR04 Ultrasonic `TRIG` |  Output   |  3.3V Logic   | Digital Pulse          | 10 µs High-frequency acoustic trigger pulse           |
| **`GPIO34`**   | HC-SR04 Ultrasonic `ECHO` |   Input   |  3.3V Logic   | Digital Pulse (GPI)    | Microsecond pulse duration (via 1kΩ/2kΩ divider)      |
| **`GPIO13`**   | IR Sensor 1 (Front-Left)  |   Input   |  3.3V Logic   | Digital (`PULLUP`)     | Active LOW obstacle/boundary collision trigger        |
| **`GPIO18`**   | IR Sensor 2 (Front-Right) |   Input   |  3.3V Logic   | Digital (`PULLUP`)     | Active LOW obstacle/boundary collision trigger        |
| **`GPIO19`**   | DHT11 / DHT22 Sensor      |  In/Out   |  3.3V Logic   | Single-Bus Protocol    | Ambient temperature and relative humidity telemetry   |
| **`GPIO4`**    | Tactile Push Button       |   Input   |  3.3V Logic   | Digital (`PULLUP`)     | Physical horn actuation button (Active LOW)           |
| **`GPIO5`**    | BC547 Transistor Base     |  Output   |  3.3V Logic   | Digital Output         | Active buzzer driver switch (via 1 kΩ base resistor)  |
| **`GPIO21`**   | Headlights Relay / MOSFET |  Output   |  3.3V Logic   | Digital Output         | Headlight LED bank power switch (Active HIGH)         |
| **`GPIO35`**   | 3S Li-ion Battery Divider |   Input   | 0–3.3V Analog | ADC1 Channel 7         | Resistor ladder (100kΩ/27kΩ) battery voltage check    |

---

## 5. AI-Related Functionality & AI Microservice Communication

Because standard microcontrollers cannot perform real-time convolutional or transformer neural network inference onboard, the AI perception pipeline is hosted on an **External FastAPI + YOLOv8 + ONNX Runtime AI Perception Microservice**.

```mermaid
sequenceDiagram
    autonumber
    participant CAM as ESP32-CAM (Port 81)
    participant AI as FastAPI YOLOv8 Microservice
    participant MCU as ESP32 DevKit (Drive MCU)
    participant GW as Backend Gateway (Port 5000)
    participant UI as Next.js 15 Web Dashboard

    CAM->>AI: 1. Raw MJPEG Video Stream (640x480 @ 25-30 FPS)
    AI->>AI: 2. PyTurboJPEG Frame Decompression (~3ms)
    AI->>AI: 3. YOLOv8n TensorRT/ONNX Inference (~8-15ms)
    AI->>AI: 4. ByteTrack Association + Pin-hole Depth Calculation (d = f*H/h)

    alt Critical Obstacle Detected (Distance < 0.5m)
        AI->>MCU: 5a. Direct Async HTTP POST /control?cmd=stop (Latency < 12ms)
        MCU->>MCU: 5b. Emergency Stop: PWM = 0 & Stop Reason = "AI_COLLISION_OVERRIDE"
        AI->>GW: 5c. Push Alert JSON (Object: person/obstacle, Distance: 0.42m)
        GW->>UI: 5d. Broadcast WebSocket / SSE Hazard Banner (Flash Red Warning)
    else Path Clear (Distance >= 0.5m)
        AI->>GW: 6a. Push Live Bounding Box & Depth Metadata (10 Hz)
        GW->>UI: 6b. Render Canvas Overlay on Video Feed
    end
```

### Depth Estimation Physics:

$$\text{Distance } (d) = \frac{f \cdot H_{\text{real}}}{h_{\text{pixels}}}$$

- $f \approx 500\text{ px}$ (Calibrated focal length of the OV2640 VGA lens).
- $H_{\text{real}}$ is reference real-world height ($1.7\text{ m}$ for `person`, $0.85\text{ m}$ for `chair`, $0.75\text{ m}$ for `table`, $0.5\text{ m}$ for `obstacle`).
- $h_{\text{pixels}}$ is bounding box pixel height.

---

## 6. Communication Protocols & Data Flow

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   COMMUNICATION PROTOCOL TOPOLOGY                                       │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────┘

 1. Direct Hard Real-Time Teleoperation:
    Mobile Controller App ───[ Bluetooth Classic RFCOMM / SPP ]───► ESP32 DevKit (Core 1)
    - Transport: Bluetooth 2.1+ EDR (Channel 1)
    - Protocol: SriTu Single-Byte ('U','D','L','R','S') & Framed ASCII ("FORWARD\n")
    - Typical Latency: 1.2 ms – 4.5 ms

 2. Web Application Teleoperation Pipeline:
    Next.js Dashboard ───[ Socket.IO / REST ]───► Express Gateway ───[ HTTP POST /control ]───► ESP32 DevKit (Core 0)
    - Transport: TCP/IP over 2.4 GHz Wi-Fi
    - Protocol: REST JSON / Query Params (?cmd=forward&pwm=200)
    - Typical Latency: 15 ms – 45 ms

 3. Upstream Telemetry Pipeline:
    ESP32 DevKit ───[ HTTP POST /telemetry @ 1Hz ]───► Express Gateway ───[ SSE / Socket.IO ]───► Next.js Dashboard
    - Transport: TCP/IP JSON Unicast
    - Telemetry Payload Size: ~450–700 bytes

 4. Video & AI Perception Pipeline:
    ESP32-CAM ───[ HTTP MJPEG Stream :81 ]───► Express Stream Proxy ───► FastAPI YOLOv8 Microservice
                                                                   └───► Next.js Video Player
```

---

## 7. API, WebSocket, MQTT & HTTP Services

### Primary HTTP REST Endpoints on Drive MCU (Port 80)

| Endpoint             |     Method     | Purpose                            | Request Parameters / Headers                                                  | Success Response Payload                                    |
| :------------------- | :------------: | :--------------------------------- | :---------------------------------------------------------------------------- | :---------------------------------------------------------- |
| **`/control`**       | `GET` / `POST` | Dispatches drive motion & PWM      | `cmd` (string: `forward`, `backward`, `left`, `right`, `stop`), `pwm` (0–255) | `{"status":"ok","cmd":"FORWARD","pwm":200}`                 |
| **`/control/mode`**  |     `POST`     | Switches Control Mode              | `mode` (`MANUAL` or `AUTOMATIC`)                                              | `{"status":"ok","mode":"AUTOMATIC"}`                        |
| **`/status`**        |     `GET`      | Returns instant telemetry snapshot | `Accept: application/json`                                                    | Full JSON Telemetry Object (Section 9)                      |
| **`/horn`**          |     `POST`     | Sounds acoustic buzzer             | `state` (`on`, `off`, `beep`)                                                 | `{"status":"ok","action":"horn_beeped"}`                    |
| **`/light`**         |     `POST`     | Toggles front headlights           | `state` (`on`, `off`, `toggle`)                                               | `{"status":"ok","light":true}`                              |
| **`/health`**        |     `GET`      | System heartbeat & free memory     | None                                                                          | `{"status":"ok","uptimeSec":452,"freeHeapBytes":198420}`    |
| **`/geofence/sync`** |     `POST`     | Overwrites active geofences in NVS | Body: Array of GeoZone JSON objects                                           | `{"status":"synchronized","zonesConfigured":4,"version":2}` |

> [!NOTE]
> **MQTT Protocol Status:** _Missing/Needs Definition in Base Docs._  
> While HTTP REST is implemented in [`07_ESP32_Firmware.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md), an MQTT 3.1.1 broker integration (e.g., Eclipse Mosquitto) is recommended for fleet deployments to reduce HTTP header overhead and provide bidirectional sub-10ms control topics (`reckonbot/bot1/cmd` and `reckonbot/bot1/telemetry`).

---

## 8. Command Processing & Control Flow

```mermaid
flowchart TD
    A[Incoming Command Arrives] --> B{Source Interface?}

    B -- Bluetooth Classic SPP --> C[Core 1: bluetoothControl]
    B -- HTTP REST API /control --> D[Core 0: handleControl]

    C --> E[Parse Single-Char 'U','D','L','R','S' or Framed Text]
    D --> F[Validate Auth Token & Extract Query/Body Params]

    E --> G[Acquire botStateMutex]
    F --> G

    G --> H{Vehicle State Check}
    H -- Emergency Stopped? --> I[Reject: Keep PWM = 0]
    H -- Geofence Speed Cap? --> J[Clamp PWM to Zone Max PWM e.g. 100]
    H -- Nominal Driving --> K[Set Target PWM e.g. 200]

    J --> L[executeDrive: Direct LEDC PWM Write]
    K --> L

    L --> M[Update lastCommandTimestampMs for Dead-Man Watchdog]
    M --> N[Release botStateMutex & Return Response/ACK]
```

---

## 9. Telemetry, Sensor Data & Status Reporting

### Canonical Telemetry JSON Schema (`POST /api/bot1/telemetry` & `GET /status`)

```json
{
  "status": "online",
  "botId": "bot1",
  "timestamp": 1771489200123,
  "uptimeSec": 1420,
  "dir": "FORWARD",
  "emergencyStopped": false,
  "stopReason": "NONE",
  "light": true,
  "gps": {
    "latitude": 11.274331,
    "longitude": 77.607765,
    "altitude": 242.5,
    "speedKmh": 4.2,
    "satellites": 8,
    "hdop": 1.15,
    "hasFix": true
  },
  "motors": {
    "leftPWM": 200,
    "rightPWM": 200,
    "direction": "FORWARD"
  },
  "ultrasonic": {
    "distanceCm": 148,
    "isObstacleDetected": false
  },
  "ir": {
    "frontLeft": false,
    "frontRight": false,
    "rearLeft": false,
    "rearRight": false
  },
  "environment": {
    "temperatureC": 28.4,
    "humidityPercent": 58.0
  },
  "battery": {
    "voltageV": 11.85,
    "percentEstimate": 82
  },
  "geofence": {
    "insideRestrictedZone": true,
    "nearestZoneName": "KEC EEE & EIE Department",
    "distanceToZoneM": 14.2,
    "isHornBlocked": true
  },
  "system": {
    "uptimeMs": 1420000,
    "freeHeapBytes": 194820,
    "wifiRssiDbm": -54
  }
}
```

---

## 10. ESP32-CAM Integration & Video/Image Workflow

The vision node is decoupled onto an **AI Thinker ESP32-CAM** module to prevent the camera DMA and JPEG compression buffers from starving the Drive MCU's memory.

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 ESP32-CAM VIDEO STREAMING ENGINE                                 │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘

 [OmniVision OV2640 Image Sensor]
              │ (8-bit Parallel DVP Interface @ 20 MHz XCLK)
              ▼
 [ESP32-CAM DMA Controller] ──► Transfers raw pixel arrays directly to 4MB External PSRAM
              │
 [Internal JPEG Hardware Encoder] (Quality: 12, Resolution: FRAMESIZE_VGA 640x480)
              │
 [HTTP MJPEG Server Task (Port 81)]
              │
              ├───► Chunk Stream Header: "Content-Type: multipart/x-mixed-replace; boundary=frame"
              ├───► Per-Frame Header:    "Content-Type: image/jpeg\r\nContent-Length: <size>\r\n\r\n"
              └───► Frame Data:          [Binary JPEG Bytes (approx. 18 KB – 32 KB per frame)]
```

- **PSRAM Allocation:** Double-buffering (`fb_count = 2`) in PSRAM allows one frame buffer to be filled by DMA while the second frame buffer is being transmitted over Wi-Fi sockets.
- **Stream Performance:** Yields sustained 25–30 FPS at 640×480 with ~180–310 mA current draw.

---

## 11. Motor-Control Logic, Safety Mechanisms & Error Handling

### Differential Steering Kinematics Truth Table

| Motion Command      | IN1 (`GPIO27`) | IN2 (`GPIO26`) | IN3 (`GPIO25`) | IN4 (`GPIO33`) | Left Speed (`ENA` / GPIO32) | Right Speed (`ENB` / GPIO14) | Robot Kinematic Action                    |
| :------------------ | :------------: | :------------: | :------------: | :------------: | :-------------------------: | :--------------------------: | :---------------------------------------- |
| **`FORWARD`**       |     `HIGH`     |     `LOW`      |     `HIGH`     |     `LOW`      |       `effectivePWM`        |        `effectivePWM`        | All 4 wheels propel forward in unison     |
| **`BACKWARD`**      |     `LOW`      |     `HIGH`     |     `LOW`      |     `HIGH`     |       `effectivePWM`        |        `effectivePWM`        | All 4 wheels propel reverse in unison     |
| **`LEFT`**          |     `LOW`      |     `HIGH`     |     `HIGH`     |     `LOW`      |       `effectivePWM`        |        `effectivePWM`        | Zero-radius counter-clockwise pivot       |
| **`RIGHT`**         |     `HIGH`     |     `LOW`      |     `LOW`      |     `HIGH`     |       `effectivePWM`        |        `effectivePWM`        | Zero-radius clockwise pivot               |
| **`FORWARD_LEFT`**  |     `HIGH`     |     `LOW`      |     `HIGH`     |     `LOW`      |    `effectivePWM * 0.25`    |        `effectivePWM`        | Smooth sweeping arc turn to the left      |
| **`FORWARD_RIGHT`** |     `HIGH`     |     `LOW`      |     `HIGH`     |     `LOW`      |       `effectivePWM`        |    `effectivePWM * 0.25`     | Smooth sweeping arc turn to the right     |
| **`STOP`**          |     `LOW`      |     `LOW`      |     `LOW`      |     `LOW`      |             `0`             |             `0`              | Immediate dynamic H-bridge freewheel/stop |

### H-Bridge Shoot-Through Transient Protection

When flipping motor direction (e.g., from `FORWARD` to `BACKWARD`), the firmware clamps `ledcWrite(ENA, 0)` and `ledcWrite(ENB, 0)` before toggling the directional GPIOs (`IN1`–`IN4`). This prevents cross-conduction current spikes across the L298N bipolar transistors that cause battery brownouts.

### Multi-Tiered Safety Matrix

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 MULTI-TIERED SAFETY ESCALATION                                   │
├────────────────────┬─────────────────────┬──────────────┬────────────────────────────────────────┤
│ Priority Level     │ Hazard Trigger      │ Delay        │ Firmware Action Taken                  │
├────────────────────┼─────────────────────┼──────────────┼────────────────────────────────────────┤
│ Level 1 (Critical) │ Ultrasonic < 20 cm  │ < 1.0 ms     │ Instant hard brake (PWM = 0), tone alert│
│ Level 1 (Critical) │ IR Sensor Tripped   │ < 0.5 ms     │ Front perimeter auto-brake             │
│ Level 1 (Critical) │ Dead-Man Timeout    │ 350 ms       │ Communication loss fail-safe stop      │
│ Level 1 (Critical) │ AI Vision Stop API  │ < 15 ms      │ Remote emergency obstacle override     │
│ Level 2 (Warning)  │ Inside Geofence Zone│ < 20 ms      │ Dynamic PWM clamp to 100 (~39% speed)  │
│ Level 2 (Warning)  │ Quiet Zone Horn Lock│ < 0.1 ms     │ Mute horn, sound 3 rapid warning beeps │
│ Level 3 (Advisory) │ Low Battery (<10.5V)│ < 1000 ms    │ Advisory flag set in telemetry payload │
│ Level 3 (Advisory) │ GPS Satellite Loss  │ Event-driven │ Maintain active restriction / safe cap │
└────────────────────┴─────────────────────┴──────────────┴────────────────────────────────────────┘
```

---

## 12. Authentication, Authorization, Device ID & Security

- **Device Identification:** Unique hardware identifier `BOT_ID = "bot1"`.
- **API Token Authentication:**
  - Inbound REST requests must supply `X-Device-Token: <SECRET_TOKEN>` in HTTP headers or `?token=<SECRET_TOKEN>` in query strings.
  - Invalid tokens receive HTTP `401 Unauthorized` (`{"error":"Unauthorized"}`).
- **Telemetry Gateway Authorization:**
  - Outbound HTTP POST telemetry from the ESP32 supplies `X-API-Key: reckonbot-secret-key-2026` to the backend gateway.
- **Bluetooth Pairing Security:**
  - Uses **Secure Simple Pairing (SSP)** with `ESP_BT_IO_CAP_NONE` ("Just Works" mode) for zero-friction 1-tap connection.
  - Auto-confirms Numeric Comparison passkeys (`ESP_BT_GAP_CFM_REQ_EVT`).
  - Fallback fixed legacy PIN `"1234"` registered via `esp_bt_gap_pin_reply()`.

---

## 13. Real-Time Communication & Synchronization

- **Loop Timing Guarantee:** Core 1 executes the main hard real-time control loop with a measured cycle execution time of **< 250 µs** (>200 Hz).
- **Command Latency Profile:**
  - Bluetooth Classic SPP: **1.2 ms** from mobile button tap to LEDC register write.
  - Wi-Fi REST API: **18 ms – 35 ms** from browser click to motor PWM update.
- **Concurrency Protection (`botStateMutex`):**
  - Core 0 background tasks acquire `botStateMutex` with a short timeout (`pdMS_TO_TICKS(10)`) before reading telemetry snapshots or updating GPS coordinates.
  - Core 1 acquires `botStateMutex` when processing drive commands, preventing 64-bit coordinate data tearing or memory corruption.

---

## 14. Offline Behavior, Reconnection & Fault Recovery

1. **Wi-Fi Network Loss:**
   - If Wi-Fi disconnects, the ESP32 smoothly falls back to standalone Bluetooth operation.
   - `WiFi.disconnect(true, false)` preserves the 2.4 GHz RF synthesizer so Bluetooth Classic remains fully discoverable and drivable.
   - Core 0 background worker attempts non-blocking reconnection every 20 seconds.
2. **Bluetooth Link Loss / Range Disconnection:**
   - If the mobile phone moves out of Bluetooth range or the app crashes without sending `STOP`, the **350 ms Dead-Man Safety Watchdog** halts all motors within 0.35 seconds.
3. **GPS Satellite Outage (Tunnels / Indoors):**
   - If `gps.location.isValid()` evaluates to `false`, the firmware maintains the last-known zone state or defaults to a safe speed clamp (`SPEED_RESTRICTED`), setting `hasFix: false` in telemetry.
4. **Ultrasonic Disconnection / Cable Break:**
   - The ultrasonic routine clamps `pulseIn()` timeout to `3500 µs` (~60 cm range). If the echo pin is disconnected or floating, it returns a safe max distance (`300 cm`) without stalling the CPU loop.

---

## 15. Task Scheduling, FreeRTOS Tasks, Interrupts & Queues

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   FREERTOS TASK ALLOCATION MAP                                   │
├────────────────────┬──────┬──────────┬────────────┬──────────────────────────────────────────────┤
│ Task Name          │ Core │ Priority │ Stack Size │ Execution Frequency & Role                   │
├────────────────────┼──────┼──────────┼────────────┼──────────────────────────────────────────────┤
│ Hard Real-Time Loop│  1   │    1     │ Main Task  │ Continuous (>200 Hz): BT SPP, PWM, Safety    │
│ "HttpServerTask"   │  0   │    1     │ 4096 bytes │ 100 Hz (10ms delay): server.handleClient()   │
│ "BgSensorTask"     │  0   │    1     │ 3072 bytes │ 50 Hz (20ms delay): GPS, DHT11, Battery ADC  │
│ "TelemetryWorker"  │  0   │    1     │ 4096 bytes │ 1 Hz (1000ms delay): HTTP POST /telemetry    │
│ "ArduinoOTA"       │  0   │    1     │ (Shared)   │ Embedded inside HttpServerTask               │
└────────────────────┴──────┴──────────┴────────────┴──────────────────────────────────────────────┘
```

---

## 16. Memory Management, Performance & Power

- **Flash Partitioning:** Configured for `Huge APP (3MB No OTA / 1MB SPIFFS)` or `Min SPIFFS (1.9MB APP with OTA)`.
- **SRAM Consumption:**
  - Total Internal DRAM: ~320 KB.
  - Static Allocation: ~122 KB (Bluedroid BT stack consumes ~65 KB, Wi-Fi stack consumes ~42 KB).
  - Dynamic Free Heap: **~194 KB to 200 KB free heap** remains available continuously.
- **Heap Fragmentation Mitigation:**
  - Real-time paths avoid dynamic `Arduino String` concatenation, using fixed pre-allocated `char[]` buffers with `snprintf()`.
- **Brownout & Power Protection:**
  - Brownout suppressor disabled during RF transmission bursts (`RTC_CNTL_BROWN_OUT_REG, 0`).
  - 100 µF smoothing capacitor buffers the 5V logic rail against L298N motor back-EMF spikes.

---

## 17. Logging, Debugging, Monitoring & OTA

### Real-Time Serial Diagnostic Logs (115200 baud)

```text
[✓] Bluetooth Classic   : READY (ReckonBot | MAC: C8:2E:18:22:98:A2)
[✓] Wi-Fi Link          : CONNECTED (IP: 10.44.173.166 | RSSI: -54 dBm)
[✓] HTTP Web Server     : LISTENING (Port 80 REST Endpoints Active)
[✓] ReckonBot v4.0.0-realtime (2026) Ready | Free Heap: 198420 bytes
[DIAG HB] BT: CONNECTED | Client: YES | RX: 420 B | TX: 1280 B | Max Loop: 210 us | Free Heap: 194820 B
```

### Over-The-Air (OTA) Updates

- `ArduinoOTA` service listens on port 3232 under hostname `reckonbot-drive-mcu`.
- `ArduinoOTA.onStart()` invokes `stopMotors()` to ensure safe vehicle resting during flashing.

---

## 18. Dependencies, Libraries & Build Requirements

### Arduino IDE & PlatformIO Compilation Target

- **Board:** `ESP32 Dev Module` or `ESP32 WROOM-DA Module` (`esp32da`).
- **Platform:** `Arduino ESP32 Core v3.3.11` (or Core v2.0.14+).
- **Clock Frequency:** `240 MHz (WiFi/BT)`.
- **Upload Speed:** `115200` or `921600` baud.

### Required Library Dependencies

| Library Name                  | Version  | Source / Repository        | Functional Purpose                              |
| :---------------------------- | :------: | :------------------------- | :---------------------------------------------- |
| **`WiFi`**                    | Built-in | ESP32 Core                 | 802.11 b/g/n station connectivity               |
| **`WebServer`**               | Built-in | ESP32 Core                 | Asynchronous HTTP REST server                   |
| **`BluetoothSerial`**         | Built-in | ESP32 Core                 | Classic Bluetooth SPP serial driver             |
| **`TinyGPSPlus`**             | `1.0.3`  | Mikal Hart (`TinyGPSPlus`) | NMEA-0183 sentence parsing & Haversine distance |
| **`DHT sensor library`**      | `1.4.7`  | Adafruit                   | Single-bus DHT11/DHT22 environmental reading    |
| **`Adafruit Unified Sensor`** | `1.1.15` | Adafruit                   | Base sensor driver abstraction                  |
| **`Preferences`**             | Built-in | ESP32 Core                 | Flash NVS geofence storage                      |
| **`HTTPClient`**              | Built-in | ESP32 Core                 | Outbound JSON telemetry POST requests           |
| **`ArduinoOTA`**              | Built-in | ESP32 Core                 | Wireless firmware updates over local Wi-Fi      |

---

## 19. Firmware Folder & File Structure

```text
ReckonBot/
├── firmware/
│   ├── esp32/                              # Master Drive MCU Firmware
│   │   ├── esp32.ino                       # Unified dual-core real-time firmware
│   │   ├── partitions.csv                  # Flash partition table (Huge APP 3MB)
│   │   └── build_opt.h                     # Compiler optimization definitions
│   └── esp32_cam/                          # Dedicated Vision Node Firmware
│       ├── esp32_cam.ino                   # OV2640 MJPEG streaming server
│       └── camera_pins.h                   # AI Thinker pin definitions
├── backend/                                # Node.js Express 5 Gateway & Proxy
│   ├── .env                                # IP configurations & secrets
│   └── src/                                # Telemetry store & REST proxy routes
├── ai_service/                             # FastAPI YOLOv8 Perception Service
│   ├── main.py                             # Microservice entry & inference loop
│   └── models/                             # YOLOv8n / YOLO11n weights
└── frontend/                               # Next.js 15 + React 19 Cockpit UI
```

---

## 20. Detailed Interaction with Referenced Architecture Docs

| Document Reference                                                                                                                  | Firmware Interaction Point                    | Implementation Mechanism                                                                   |
| :---------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------------------- |
| [`05_System_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md)             | Tier 2 (Embedded Firmware) & Tier 4 (Gateway) | Telemetry pushed via `POST /api/bot1/telemetry`; controls ingested via `POST /control`.    |
| [`06_Hardware_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md)         | Master GPIO Mapping & Circuits                | Exact match on GPIO32/14 (LEDC), GPIO15/34 (HC-SR04), GPIO16 (GPS), GPIO5 (Buzzer).        |
| [`08_ESP32_CAM.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/08_ESP32_CAM.md)                                 | Dedicated Vision Node Separation              | ESP32-CAM streams MJPEG on port 81 independently from Drive MCU.                           |
| [`09_Sensors_and_Motor_Control.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/09_Sensors_and_Motor_Control.md) | Actuation Kinematics & Ultrasonic Math        | Differential PWM modulation table and ultrasonic distance calculation formula implemented. |
| [`10_AI_Architecture.md`](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md)                     | Emergency Braking & Collision Guard           | AI microservice triggers sub-15ms override via `POST /control?cmd=stop`.                   |

---

## 21. Complete End-to-End Workflow

```text
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       FULL END-TO-END WORKFLOW                                         │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘

 [1. User Action in Browser]
       │ Operator presses 'W' or taps Virtual D-Pad Forward in Next.js Cockpit
       ▼
 [2. Web Application Request]
       │ Next.js dispatches HTTP POST /api/bot1/control?cmd=forward to Express Gateway
       ▼
 [3. Gateway Validation & Routing]
       │ Gateway checks auth token and forwards HTTP POST to ESP32 DevKit (http://10.44.173.166/control)
       ▼
 [4. Embedded Firmware Ingestion (Core 0)]
       │ HttpServerTask receives request, parses 'cmd=forward', acquires botStateMutex
       ▼
 [5. Real-Time Motor Drive Execution (Core 1)]
       │ Drive engine verifies obstacle clearance (>20cm) and geofence speed limits
       │ LEDC writes PWM duty cycle (200/255) to GPIO32 (ENA) & GPIO14 (ENB); sets GPIO27/25 HIGH
       ▼
 [6. Physical Vehicle Motion]
       │ 4WD TT gear motors rotate forward; vehicle propels forward across the ground
       ▼
 [7. Sensor Acquisition & Camera Streaming]
       │ HC-SR04 measures obstacle distance (148cm); GPS updates coordinates (11.274331, 77.607765)
       │ ESP32-CAM captures 640x480 video frame and streams to AI microservice
       ▼
 [8. AI Perception & Depth Analysis]
       │ YOLOv8 detects hallway (clear path, distance > 2.5m); no emergency stop triggered
       ▼
 [9. Telemetry & Video Feedback to UI]
       │ ESP32 POSTs JSON telemetry to Gateway (1Hz); Gateway pushes via SSE/WebSockets to Next.js
       │ Next.js live telemetry gauges update (PWM: 200, Speed: 4.2 km/h, Zone: Campus)
```

---

## 22. Required Interfaces, APIs, Formats & Data Structures

### Primary C++ Data Structures (`esp32.ino`)

```cpp
enum DriveCommand {
  CMD_STOP,
  CMD_FORWARD,
  CMD_BACKWARD,
  CMD_LEFT,
  CMD_RIGHT,
  CMD_PIVOT_LEFT,
  CMD_PIVOT_RIGHT,
  CMD_FORWARD_LEFT,
  CMD_FORWARD_RIGHT,
  CMD_BACKWARD_LEFT,
  CMD_BACKWARD_RIGHT
};

struct GeoZone {
  char id[24];
  char name[48];
  double lat;
  double lon;
  float radiusMeters;
  uint8_t speedLimitPWM;
  bool isQuietZone;
  bool isRestricted;
};

struct VehicleStatus {
  int currentPwm;
  int userPwmTarget;
  bool emergencyStopped;
  const char* stopReason;
  bool lightActive;

  bool gpsFix;
  double latitude;
  double longitude;
  double altitudeM;
  double speedKmh;
  double hdop;
  int satellites;
  bool insideGeofence;
  bool hornBlocked;
  double distanceToNearestZone;
  char activeZoneName[48];

  long ultrasonicDistanceCm;
  bool isObstacleDetected;
  bool irFrontLeft;
  bool irFrontRight;
  bool irRearLeft;
  bool irRearRight;

  float temperatureC;
  float humidityPct;
  float batteryVoltageV;
  int batteryPercent;

  unsigned long lastCommandTimestampMs;
  unsigned long lastSensorTickMs;
  unsigned long lastGpsTickMs;
  unsigned long lastBatteryTickMs;
  unsigned long lastWifiCheckMs;
  int wifiRssiDbm;
  uint32_t freeHeapBytes;
};
```

---

## 23. Potential Architecture Gaps, Inconsistencies & Integration Risks

| Identified Gap / Inconsistency                                     | Description in Base Documents                             | Potential Integration Risk                                                  | Recommended Resolution (Implemented)                                                  |
| :----------------------------------------------------------------- | :-------------------------------------------------------- | :-------------------------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| **`pulseIn()` Blocking Core 1**                                    | Base docs specified 25 ms timeout on HC-SR04 `pulseIn()`. | Stalls the control loop for 25 ms per cycle, causing motor stutter and lag. | **Clamped timeout to 3500 µs (<3.5 ms)** to eliminate CPU busy-wait stalls.           |
| **Synchronous HTTP in Main Loop**                                  | Base docs ran `server.handleClient()` in `loop()`.        | Incoming HTTP requests blocked drive loop for 15–120 ms.                    | **Offloaded HTTP Web Server to dedicated Core 0 task.**                               |
| **Bluetooth vs Wi-Fi Preprocessor**                                | GCC `__has_include` failed on some Windows toolchains.    | Silently compiled out Bluetooth Classic driver.                             | **Targeted hardware architecture `#if !defined(CONFIG_IDF_TARGET_ESP32S3)...`.**      |
| **Android Pairing Conflict**                                       | Legacy PIN conflicting with SSP auto-pairing.             | Android displayed _"Incorrect PIN or passkey"_.                             | **Configured `ESP_BT_IO_CAP_NONE` ("Just Works") with auto-confirming GAP callback.** |
| **Missing/Needs Definition:** Dynamic IP Discovery                 | IP addresses are hardcoded in `.env`.                     | If DHCP changes the ESP32 IP, the backend loses connection.                 | **Implement mDNS (`reckonbot-drive.local`) or UDP broadcast discovery.**              |
| **Missing/Needs Definition:** Bidirectional WebSocket on Drive MCU | Direct Drive MCU communication uses HTTP REST polling.    | 15–40 ms latency for web teleoperation commands.                            | **Implement lightweight `ESPAsyncWebServer` with WebSocket endpoint `/ws`.**          |

---

## 24. Recommendations for Production Hardening

1. **Adopt WebSocket Server on Drive MCU:**
   - Replace HTTP REST polling on the ESP32 with a lightweight WebSocket server (`ESPAsyncWebServer` + `AsyncTCP`). This reduces command teleoperation latency from ~30 ms to **< 5 ms**.
2. **Implement mDNS Device Discovery:**
   - Broadcast `reckonbot-drive.local` and `reckonbot-cam.local` via `ESPmDNS` so the Node.js backend never needs hardcoded IP addresses.
3. **Add Hardware Watchdog Timer (WDT):**
   - Enable the ESP32 hardware Task Watchdog Timer (`esp_task_wdt`) on Core 1 set to 1000 ms to automatically reset the microcontroller in the event of an unhandled hardware freeze.
4. **Implement Smooth Motor Acceleration Curves:**
   - Add S-curve / trapezoidal acceleration ramp-ups in `setMotorOutputs()` to eliminate mechanical wheel slip and gearbox wear on high-torque DC TT motors.

---

## 25. Complete Implementation Roadmap

```text
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                     SYSTEM IMPLEMENTATION ROADMAP                                      │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘

 [Phase 1: Embedded Firmware Hardening] ──► COMPLETE (v4.0.0 Real-Time Firmware in Place)
  ├─ Dual-Core FreeRTOS Partitioning (Core 1: Real-Time Drive / Core 0: Network & Sensors)
  ├─ Non-blocking Bluetooth Classic SPP & GAP Pairing Handshake
  ├─ Clamped Ultrasonic Timing & H-Bridge Shoot-Through Protection
  └─ 350ms Active Dead-Man Watchdog Implementation

 [Phase 2: Backend Orchestrator & Proxy Sync] ──► IN PROGRESS
  ├─ Verify ESP32 dynamic IP matching in backend/.env (ESP32_DRIVE_IP=10.44.173.166)
  ├─ Test Telemetry Ingestion route (POST /api/bot1/telemetry) with 1Hz live snapshots
  └─ Validate MJPEG Stream Proxy on port 5000 (/api/bot1/stream -> ESP32-CAM :81)

 [Phase 3: AI Perception Microservice Integration] ──► NEXT
  ├─ Deploy FastAPI YOLOv8 service on edge server/PC (Port 8000)
  ├─ Connect PyTurboJPEG consumer to backend video proxy stream
  ├─ Validate 0.5m Monocular Depth Estimation & Sub-15ms Async Emergency Stop Dispatch
  └─ Verify ByteTrack persistent tracking for indoor obstacle classes (person, chair, table)

 [Phase 4: Web Application Cockpit Verification] ──► NEXT
  ├─ Next.js 15 Command Dashboard live teleoperation validation (Virtual D-Pad & Keyboard Controls)
  ├─ Real-time Canvas Bounding Box Overlays from AI Perception WebSocket
  └─ Interactive Geofence Proximity Meters & Automated Speed Restriction Gauges
```

---

## 5. Related Documentation

- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Pinout mappings.
- [09_Sensors_and_Motor_Control.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/09_Sensors_and_Motor_Control.md) — Detailed sensor math and motor controls.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — Embedded REST API specifications.
- [26_Testing_and_Validation.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/26_Testing_and_Validation.md) — Firmware test protocols.
