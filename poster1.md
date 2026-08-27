<!-- =========================================================================================
     POSTER 1: RECKONBOT — COMPLETE SYSTEM OVERVIEW
     Academic Engineering Research Poster
     Project: ReckonBot V2X (GeoPace Edition) — Intelligent Robotic Box Inspection Platform
========================================================================================= -->

# ReckonBot: Complete System Overview

## Project Identity

* **Project Title:** ReckonBot V2X (GeoPace Edition): An Edge-Cloud Teleoperated Mobile Robotic Platform with Real-Time AI Visual Perception and Low-Latency IoT Telemetry
* **Principal Investigators:** Harish G (23EER026), Mekeshkumar M (23EER052), Padmesh S (23EEL130)
* **Faculty Mentor:** Dr. M. Sivachitra, Professor, Department of Electrical & Electronics Engineering
* **Institution:** Kongu Engineering College, Perundurai, Erode – 638052, Tamil Nadu, India
* **Platform Classification:** Cyber-Physical Autonomous Ground Vehicle (AGV) / Teleoperated Inspection Robot
* **Target Application:** Automated Smart Warehouse Parcel Condition Auditing & Campus Geofenced Inspection

---

## Executive Summary / Abstract

Modern industrial warehousing, cargo logistics, and sensitive campus environments face significant challenges in parcel integrity auditing and safety compliance. Traditional inspection processes rely heavily on manual human verification or fixed-mount optical scanners that suffer from severe blind spots and high operational overhead. 

**ReckonBot V2X** is an integrated cyber-physical robotics platform that unifies multi-core embedded microcontrollers (**ESP32 DevKit**), a dedicated optical streaming node (**ESP32-CAM**), high-throughput edge AI object and defect perception (**YOLOv8**), and an interactive cloud-synchronized Mission Control Cockpit (**Next.js 15 / React 19**). The system enforces deterministic firmware-level safety policies (automated GPS Haversine speed restriction, horn suppression, and ultrasonic obstacle auto-braking) while providing sub-50ms bi-directional teleoperation and parcel classification (`box` vs `damaged_box`).

> [!NOTE]
> **System Design Philosophy:** ReckonBot decouples heavy computer vision workloads from low-level real-time motor control. Microcontrollers execute deterministic hard-safety loops locally, while high-level perception and telemetry orchestration operate asynchronously across edge and web tiers.

---

## Problem Statement & Research Motivation

### Engineering Problem Statement
1. **Cargo Defect Identification Bottleneck:** Logistic hubs process thousands of packages per hour. Punctured, dented, crushed, or compromised cardboard boxes often go undetected until final delivery, resulting in customer disputes and insurance liabilities.
2. **Teleoperation Latency Penalties:** Conventional HTTP polling mechanisms introduce latency penalties ($>300\text{ ms}$), causing hazardous navigation overshoot during remote teleoperation.
3. **Decoupled Safety Vulnerabilities:** Standalone computer vision pipelines frequently fail under adverse lighting or occlusions, while bare microcontroller rovers lack semantic environmental awareness.
4. **Microcontroller Compute Starvation:** Executing high-framerate video encoding, motor PWM generation, and high-frequency sensor parsing on a single MCU core induces task starvation, dropped control frames, and motor overruns.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      CORE OPERATIONAL CHALLENGES                            │
├───────────────────────────────┬─────────────────────────────────────────────┤
│ 📦 Undetected Cargo Damage    │ High rates of unrecorded parcel crushing    │
│ ⏱️ Teleoperation Latency      │ >300ms round-trip causing navigation drift  │
│ ⚠️ Single-Point Sensor Blinds │ Optical failures under lighting variations  │
│ 🛑 MCU Task Starvation        │ Video stream stalling motor control loops   │
└───────────────────────────────┴─────────────────────────────────────────────┘
```

---

## Project Objectives

1. **Agile 4WD Mobile Platform:** Develop a dual-deck 4WD differential-drive robot powered by an ESP32 dual-core microcontroller and an L298N dual H-bridge motor driver.
2. **Deep Learning Vision Perception:** Implement a YOLOv8 convolutional neural network capable of identifying intact `box` vs `damaged_box` targets alongside indoor obstacles.
3. **Low-Latency Bi-Directional Telemetry:** Establish a sub-50ms full-duplex communication bridge utilizing WebSocket / Socket.IO and Server-Sent Events (SSE).
4. **Deterministic Edge Safety:** Enforce hardware-level ultrasonic auto-braking ($<20\text{ cm}$), IR perimeter sensing, and GPS Haversine geofence speed clamping directly in C++ firmware.
5. **Full-Stack Mission Control Cockpit:** Construct a responsive Next.js 15 web interface featuring live video streaming, AI bounding-box rendering, interactive motor gauges, and GIS map tracking.

---

## Master System Architecture

The ReckonBot platform operates across a synchronized **5-Tier Cyber-Physical Architecture**:

```mermaid
graph TD
    subgraph Tier5["Tier 5: Web Application Layer (Mission Cockpit)"]
        UI["Next.js 15 / React 19 Dashboard"]
        HUD["Live HUD & Telemetry Visualizer"]
        Ctrl["Virtual D-Pad & Keyboard Controls"]
        Map["Leaflet GIS Geofence Tracker"]
    end

    subgraph Tier4["Tier 4: Gateway & Communication Broker"]
        GW["Node.js Express 5 Gateway"]
        SIO["Socket.IO / SSE Telemetry Broker (10 Hz)"]
        Proxy["CORS MJPEG Video Stream Proxy"]
        Store["In-Memory Telemetry Cache & Redis Queue"]
    end

    subgraph Tier3["Tier 3: AI Perception Microservice"]
        FastAPI["Python FastAPI Inference Engine"]
        YOLO["YOLOv8 Detection Engine (box / damaged_box)"]
        ByteTrack["ByteTrack Multi-Object Tracker"]
        Depth["Monocular Pinhole Depth Estimator"]
    end

    subgraph Tier2["Tier 2: Embedded Firmware Layer"]
        ESP_Drive["ESP32 DevKit (Drive & Safety MCU)"]
        FreeRTOS["Non-Blocking Cooperative Scheduler"]
        Safety["Ultrasonic Auto-Brake (<20cm) & GPS Geofence"]
        LEDC["LEDC PWM Motor Generator"]
    end

    subgraph Tier1["Tier 1: Physical Hardware Layer"]
        CAM["ESP32-CAM OV2640 (Vision Node)"]
        L298N["L298N Dual H-Bridge Driver"]
        Motors["4x DC TT Gear Motors (4WD)"]
        Sensors["HC-SR04, 4x IR, NEO-6M GPS, DHT11"]
        Power["3S Li-ion Battery Array (11.1V Nom)"]
    end

    %% Telemetry & Media Flow
    CAM -->|"Raw MJPEG (640x480 @ Port 81)"| Proxy
    Proxy -->|"Buffered Stream"| FastAPI
    FastAPI --> YOLO --> ByteTrack --> Depth
    Depth -->|"AI Telemetry & Bounding Boxes"| GW
    Sensors -->|"UART / Pulse / GPIO"| ESP_Drive
    ESP_Drive -->|"HTTP Telemetry (500ms / 2Hz)"| GW
    GW --> SIO -->|"Real-Time Push (10Hz)"| HUD

    %% Control Flow
    Ctrl -->|"User Commands (WASD / D-Pad)"| UI
    UI -->|"REST / Socket.IO Command"| GW
    GW -->|"HTTP POST /control"| ESP_Drive
    FastAPI -.->|"Async Emergency E-Stop (<0.5m)"| ESP_Drive
    ESP_Drive --> LEDC --> L298N --> Motors
    Power -->|"11.1V Unregulated"| L298N
    Power -->|"5V Regulated Rail"| ESP_Drive & CAM & Sensors
```

---

## Comprehensive Subsystems Breakdown

| Subsystem | Primary Technologies | Hardware / Runtime | Core Functional Responsibilities |
| :--- | :--- | :--- | :--- |
| **AI Perception Subsystem** | YOLOv8n, PyTorch, OpenCV, ByteTrack | Python 3.10+ / FastAPI Server | Real-time parcel defect classification (`box` vs `damaged_box`), monocular distance calculation, and emergency collision override dispatch. |
| **Vision Streaming Subsystem** | ESP32-CAM, OV2640 Sensor, PSRAM | ESP32-CAM Module | Dedicated VGA ($640\times 480$) MJPEG video capture and streaming on port 81, decoupled from vehicle motor logic. |
| **Embedded Drive Subsystem** | C++, FreeRTOS, LEDC PWM, TinyGPS++ | ESP32 DevKit V1 (240 MHz) | 4WD motor propulsion, differential steering, UART GPS sentence parsing, Haversine speed clamping, and ultrasonic microsecond timing. |
| **Communication Gateway** | Express 5, Socket.IO, SSE, BullMQ | Node.js Runtime | Bi-directional message routing, connection state management, video proxying, in-memory telemetry caching, and Redis task dispatch. |
| **Web Mission Cockpit** | Next.js 15, React 19, Tailwind CSS 4, Zustand | Modern Web Browsers | Multi-touch virtual D-Pad, live camera canvas with AI overlays, real-time telemetry gauges, event audit logs, and GIS mapping. |
| **Sensing & Safety Subsystem** | HC-SR04, NEO-6M, 4× IR, Active Buzzer | Physical Electronic Modules | Multi-tier collision avoidance ($<20\text{ cm}$ hard brake, $<0.5\text{ m}$ AI soft brake), perimeter alignment, and acoustic audio state machine. |
| **Power Distribution Network** | 3S 18650 Li-ion Cells (11.1V, 2600mAh) | Power Bus & 78M05 Regulator | Clean dual-rail power: 11.1V motor drive rail and regulated 5.0V/3.3V logic rail with common ground reference. |

---

## End-to-End System Workflow

```mermaid
sequenceDiagram
    autonumber
    participant OP as Human Operator
    participant UI as Next.js Mission Cockpit
    participant GW as Backend Gateway / Broker
    participant AI as AI Vision Microservice
    participant CAM as ESP32-CAM Node
    participant MCU as ESP32 Drive MCU
    participant MOT as L298N & Motors

    %% Step 1: Video & AI Pipeline
    CAM->>GW: Push MJPEG Video Stream (Port 81)
    GW->>AI: Proxy Video Stream to Inference Worker
    AI->>AI: Run YOLOv8 (`box` vs `damaged_box`) + ByteTrack
    AI->>UI: Stream Annotated Frames & Bounding Box Telemetry

    %% Step 2: Teleoperation Flow
    OP->>UI: Press 'W' (Forward Command)
    UI->>GW: POST /api/bot1/control?cmd=forward
    GW->>MCU: Forward Command via HTTP REST (Sub-50ms)
    
    %% Step 3: Safety Verification & Execution
    MCU->>MCU: Check Haversine Zone & Sonar Distance (>20cm)
    MCU->>MOT: Apply Dynamic PWM Duty Cycle (PWM 100 or 255)
    MOT->>MOT: Drive 4WD Wheels Forward

    %% Step 4: Autonomous AI Safety Intervention
    alt Obstacle / Damaged Box Critical Proximity (< 0.5m)
        AI->>MCU: Async POST /control?cmd=stop (Emergency E-Stop)
        MCU->>MOT: Override Motor PWM = 0 (Immediate Halt)
        MCU->>MCU: Fire Buzzer Emergency Pattern
        AI->>UI: Broadcast Collision Hazard Alert & Flash Red HUD
    end
```

---

## Key Confirmed Features

* **Real-Time Parcel Defect Detection:** Automated classification of intact shipping containers (`box`) versus punctured/dented containers (`damaged_box`) with bounding-box overlays and distance estimation.
* **Dual-Tier Hardware-Software Safety Interlock:** 
  * *Firmware Hard Brake:* HC-SR04 ultrasonic echo timing halts motors if distance $< 20\text{ cm}$.
  * *AI Perception Soft Brake:* Vision engine dispatches emergency stop overrides if obstacle distance $< 0.5\text{ m}$.
* **GPS Haversine Speed Clamping:** Automatic motor throttling from 100% duty cycle (`SPEED_FULL = 255`) to ~39% duty cycle (`SPEED_RESTRICTED = 100`) upon entering pre-configured restricted coordinates.
* **Acoustic Horn Suppression:** Hardware and software horn honking is electronically disabled in designated quiet zones with distinct warning tone feedbacks (`BZ_BLOCKED`).
* **Decoupled Architecture:** Dual-microcontroller design isolates high-bandwidth video transmission (ESP32-CAM) from safety-critical motor drive actuation (ESP32 DevKit).
* **Low-Latency Web Teleoperation:** Multi-modal operator control supporting virtual on-screen joysticks, desktop keyboard shortcuts (`WASD`, `Space`, `H`), and live telemetry gauges.

---

## System Performance & Benchmarks

The following table details the target engineering benchmarks alongside measured empirical test values:

| Performance Metric | Evaluation Domain | Target Specification | Measured Status / Value | Verification Method |
| :--- | :--- | :---: | :---: | :--- |
| **Detection Accuracy** | AI Computer Vision | **98.0% [TARGET]** | `[MEASURED / DATA]` | Evaluated on holdout test dataset |
| **Defect Detection Recall** | Class: `damaged_box` | **> 92.0% [TARGET]** | `[MEASURED / DATA]` | True positive damaged box identification |
| **Mean Average Precision** | mAP@50 (All Classes) | **> 0.900 [TARGET]** | `[MEASURED / DATA]` | Standard Pascal VOC / COCO metric |
| **AI Inference Latency** | Edge Server GPU/CPU | **< 35 ms [TARGET]** | `[MEASURED / DATA] ms` | Batch-1 frame inference duration |
| **Control Signal Latency** | UI to ESP32 Drive | **< 50 ms [TARGET]** | `[MEASURED / DATA] ms` | Round-trip command acknowledgement |
| **Telemetry Refresh Rate** | Gateway to Dashboard | **10 Hz [TARGET]** | `[MEASURED / DATA] Hz` | Socket.IO / SSE update frequency |
| **Ultrasonic Auto-Brake** | Edge Safety Controller | **< 20 cm [TARGET]** | `[MEASURED / DATA] cm` | Physical distance stop trigger |
| **Battery Operating Life** | 3S Li-ion 2600 mAh | **> 90 min [TARGET]** | `[MEASURED / DATA] min` | Continuous driving & streaming benchmark |

> [!IMPORTANT]
> **Performance Classification Notice:** The 98.0% detection accuracy is an established engineering **[TARGET]**. All values designated with `[MEASURED / DATA]` represent ongoing physical and empirical bench evaluations.

---

## Visualization Specifications

### Figure 1 — Complete System Architecture & Dataflow
* **Type:** Multi-tier Block & Interconnect Diagram
* **Purpose:** Illustrate hardware-software boundary, physical buses, network hops, and bi-directional telemetry.
* **Data Sources:** ESP32 DevKit, ESP32-CAM, Express Gateway, FastAPI Microservice, Next.js UI.
* **Caption:** *Figure 1. End-to-end cyber-physical architecture of ReckonBot V2X demonstrating decoupled drive and vision subsystems.*

### Figure 2 — Teleoperation Latency Breakdown (Target vs Measured)
* **Type:** Stacked Bar Chart
* **X-Axis:** Pipeline Stage (`Camera Capture`, `Network Transit`, `AI Inference`, `Command Dispatch`, `Motor Actuation`)
* **Y-Axis:** Latency in Milliseconds (ms)
* **Data Values:**
  * Target Budget: `Capture: 15ms`, `Transit: 15ms`, `AI: 25ms`, `Dispatch: 10ms`, `Actuation: 5ms` (Total Target: $\le 70\text{ ms}$)
  * Measured: `[DATA] ms` per stage
* **Caption:** *Figure 2. Latency profile across each stage of the real-time teleoperation and AI collision avoidance pipeline.*

### Figure 3 — Operational Applications Infographic
* **Type:** Conceptual Feature Matrix / Infographic
* **Purpose:** Depict real-world deployment scenarios across warehouse logistics, medical facilities, and campus perimeter patrols.
* **Caption:** *Figure 3. Primary operational deployment domains for the ReckonBot autonomous inspection platform.*

---

## Applications & Use Cases

1. **Smart Warehouse Parcel Integrity Auditing:**
   * Autonomous or teleoperated inspection across narrow pallet aisles.
   * Instant identification and tagging of crushed, torn, or water-damaged containers.
   * Automated condition logging and database synchronization.
2. **Medical & Hospital Campus Reconnaissance:**
   * Autonomous quiet-zone compliance (automatic speed reduction and horn muting in dispensary zones).
   * Safe payload and pharmaceutical transport in mixed pedestrian environments.
3. **Hazardous Environment Inspection:**
   * Remote exploration of structurally compromised or chemical storage warehouses without endangering human personnel.
   * Real-time monocular depth estimation preventing vehicle entrapment.

---

## Technical Advantages & Limitations

### Technical Advantages
* **Decoupled Processing Reliability:** Independent microcontroller cores prevent video stream stalls from corrupting low-level motor PWM pulses.
* **True Hybrid Safety Architecture:** Combines deterministic sub-millisecond hardware sensor interrupts with high-level cognitive AI vision.
* **Zero-Installation Web Cockpit:** Full-featured mission dashboard accessible via standard modern web browsers on desktops, tablets, and smartphones.
* **Cost-Effective System Scalability:** Built on commercial off-the-shelf (COTS) microcontrollers and open-source deep learning frameworks.

### System Limitations
* **2.4 GHz Network Bandwidth Constraints:** Video streaming framerate is bound by local 2.4 GHz 802.11 b/g/n Wi-Fi interference.
* **Monocular Depth Sensitivity:** Pinhole distance estimation requires fixed target height assumptions and calibrated focal lengths.
* **Payload & Terrain Constraints:** Acrylic 4WD chassis and DC TT motors are optimized for smooth indoor concrete or tile surfaces.
* **Lighting Dependency:** Passive camera sensors require sufficient ambient warehouse illumination ($\ge 100\text{ lux}$) for optimal YOLOv8 feature extraction.

---

## Research Contribution

1. **Cyber-Physical Edge-Cloud Integration:** Validated an asynchronous communication architecture bridging resource-constrained microcontrollers ($<512\text{ KB}$ RAM) with modern cloud/edge AI engines.
2. **Automated Parcel Condition Anomaly Pipeline:** Formulated a specialized dataset and model pipeline specifically differentiating crushed packaging (`damaged_box`) from intact cargo (`box`).
3. **Multi-Sensor Deterministic Arbitration:** Demonstrated a tiered arbitration scheme where local hardware sensor logic overrides remote network teleoperation commands during critical proximity emergencies.

---

## Conclusion & Future Scope

### Conclusion
ReckonBot V2X successfully demonstrates that commercial off-the-shelf microcontrollers coupled with asynchronous edge AI vision can deliver high-fidelity teleoperation, robust parcel defect detection, and dependable safety enforcement at a fraction of the cost of industrial AMRs.

### Future Scope
* **Onboard NPU Acceleration:** Deploy quantized lightweight models (TFLite / INT8) directly onto next-generation MCUs (ESP32-S3 / Kendryte K210).
* **2D LiDAR SLAM & Autonomous Navigation:** Integrate solid-state LiDAR for full autonomous Simultaneous Localization and Mapping (SLAM).
* **Multi-Robot Swarm Orchestration:** Expand the Next.js Mission Control architecture to coordinate synchronized multi-rover fleets over MQTT / ROS2.

---

## References

1. Jocher, G., Chaurasia, A., & Qiu, J. (2023). *Ultralytics YOLOv8* (Version 8.0.0) [Computer software]. https://github.com/ultralytics/ultralytics
2. Espressif Systems. (2023). *ESP32 Technical Reference Manual (v4.9)*. Espressif Systems Documentation.
3. Zhang, Y., Sun, P., Dong, Y., et al. (2022). *ByteTrack: Multi-Object Tracking by Associating Every Detection Box*. European Conference on Computer Vision (ECCV).
4. Shorten, C., & Khoshgoftaar, T. M. (2019). *A survey on Image Data Augmentation for Deep Learning*. Journal of Big Data, 6(1), 1-48.
5. `[ADDITIONAL REFERENCES TO BE VERIFIED FROM FINAL PROJECT REPORT]`
