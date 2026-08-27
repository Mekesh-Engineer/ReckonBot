# 10. AI Architecture

## 1. Executive Summary

This document specifies the end-to-end artificial intelligence and computer vision perception architecture for the **ReckonBot V2X** mobile robotics platform. It outlines the multi-tiered AI models, system topology, streaming and inference pipelines, selected Roboflow training datasets, standardized indoor class taxonomy, geometric depth estimation, temporal tracking, emergency auto-braking protocols, APIs, security, and edge acceleration techniques.

To preserve strict real-time determinism on the vehicle's microcontrollers (ESP32 DevKit and ESP32-CAM), compute-intensive neural network inference is decoupled from the onboard hardware and hosted within a dedicated, high-throughput **Python FastAPI + Ultralytics YOLO + OpenCV + ONNX Runtime** microservice.

---

## 2. Multi-Tiered AI System Architecture Topology

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        AI Perception Architecture                      │
└────────────────────────────────────────────────────────────────────────┘

 1. Micro-Edge Layer (Onboard ESP32 DevKit & ESP32-CAM)
    ├── Deterministic Sensor Fusion (HC-SR04 + 4x IR + GPS Haversine)
    └── Dedicated MJPEG Capture Node (ESP32-CAM OV2640 @ VGA 640x480)
                                ▲
                                │ Raw MJPEG (Port 81) / HTTP Telemetry
                                ▼
 2. Edge / Local AI Inference Gateway (FastAPI Microservice on Server/PC)
    ├── Stream Ingestion Worker (PyTurboJPEG async decoding)
    ├── Primary Vision Model: YOLOv8n / YOLO11n (2D Object & Person Detection)
    ├── Temporal Multi-Object Tracker: ByteTrack (Persistent Track IDs & Vectors)
    ├── Geometric Depth Engine: Pin-Hole Monocular Depth Estimation
    └── Collision Guard Service: Sub-50ms Async Emergency Stop Dispatch
                                ▲
                                │ WebSocket / REST Control Bridge
                                ▼
 3. Client & Orchestration Layer (Next.js Dashboard + Node/Python Backend)
    ├── Live Annotated Stream Rendering (<canvas> / MJPEG Proxy)
    ├── Real-Time Bounding Box & Distance Telemetry Visualizer
    └── Event Logging & Emergency Alert Broadcasting
```

---

## 3. Deep Learning Models & Capabilities

### 3.1 Object & Obstacle Detection (YOLOv8n / YOLO11n)

- **Base Architecture**: Ultralytics YOLOv8n (Nano) or YOLO11n initialized with COCO weights and fine-tuned on curated indoor navigation datasets.
- **Input Resolution**: VGA ($640\times 480$) or $640\times 640$ RGB frames.
- **Confidence Threshold**: $\ge 0.50$ minimum detection confidence.
- **Inference Latency Profile**:
  - NVIDIA GPU (TensorRT FP16): $6\text{ ms} - 12\text{ ms}$
  - Intel/AMD CPU (ONNX Runtime): $25\text{ ms} - 40\text{ ms}$

### 3.2 Standardized Indoor Target Classes (8-Class Taxonomy)

The model is trained to recognize 8 essential indoor robotics and warehouse navigation classes mapped across the merged datasets:

| Class ID (YOLO) | Project Semantic ID | Class Name              | Operational Purpose in ReckonBot              | Actions Triggered                                                            |
| :-------------: | :-----------------: | :---------------------- | :-------------------------------------------- | :--------------------------------------------------------------------------- |
|       `0`       |         `0`         | **`person`**            | Living-person detection & collision avoidance | Throttle speed to 39% (PWM 100), mute horn, auto-brake if $d < 0.5\text{ m}$ |
|       `1`       |         `1`         | **`chair`**             | Furniture & mobile obstacle detection         | Avoidance steering, prevents running into chair wheel bases                  |
|       `2`       |         `2`         | **`table`**             | Desk, workbench & furniture detection         | Overrides ultrasonic blind spots caused by thin table legs                   |
|       `3`       |         `3`         | **`door`**              | Doorway & entryway navigation awareness       | Path/corridor navigation, entryway traversal                                 |
|       `4`       |         `4`         | **`box`**               | Package & warehouse obstacle detection        | Proximity warning, obstacle avoidance                                        |
|       `5`       |         `5`         | **`cone`**              | Safety & temporary obstacle detection         | Zone boundary detection & path diversion                                     |
|       `6`       |         `6`         | **`damaged_box`**       | Package-condition anomaly detection           | Hazardous obstacle avoidance & condition logging                             |
|       `7`       |         `7`         | **`fire_extinguisher`** | Safety-equipment & landmark recognition       | Hazard boundary recognition, safety landmark logging                         |

---

## 4. Selected Roboflow Training Datasets & Pipeline

The AI vision model is trained by merging 5 specialized Roboflow datasets into a unified indoor perception dataset (`ironbar` workspace):

### 4.1 Dataset Sources & Roboflow Download Script

```python
# Install Roboflow SDK
# !pip install roboflow

from roboflow import Roboflow

rf = Roboflow(api_key="YOUR_ROBOFLOW_API_KEY")

# 1. Warehouse Obstacles Dataset
project_obstacles = rf.workspace("ironbar").project("warehouse-obstacles-rwipc")
dataset_obstacles = project_obstacles.version(1).download("yolov8")

# 2. Table & Person Dataset
project_table_person = rf.workspace("ironbar").project("table-person-vnifs")
dataset_table_person = project_table_person.version(1).download("yolov8")

# 3. Chair Label Dataset
project_chair = rf.workspace("ironbar").project("chair-label-riokg")
dataset_chair = project_chair.version(1).download("yolov8")

# 4. Door Detection Dataset
project_door = rf.workspace("ironbar").project("door-iuszb-z8qyq")
dataset_door = project_door.version(1).download("yolov8")

# 5. Dedicated Person Detector Dataset
project_person = rf.workspace("ironbar").project("person-detector-8s1wu-idrbd")
dataset_person = project_person.version(1).download("yolov8")
```

### 4.2 Dataset Merging & Label Harmonization

```text
┌──────────────────────────────────────────────┐
│       Roboflow Source Datasets (v1)          │
├──────────────────────────────────────────────┤
│ 1. warehouse-obstacles-rwipc ──► obstacle    │
│ 2. table-person-vnifs        ──► table, person
│ 3. chair-label-riokg         ──► chair       │
│ 4. door-iuszb-z8qyq          ──► door        │
│ 5. person-detector-8s1wu-idrbd► person       │
└──────────────────────┬───────────────────────┘
                       │ Label Mapping & Merging
                       ▼
┌──────────────────────────────────────────────┐
│ Unified ReckonBot Dataset (data.yaml)        │
│ Classes (5): [person, obstacle, chair,       │
│               table, door]                   │
└──────────────────────────────────────────────┘
```

---

## 5. Temporal Tracking & Depth Estimation

### 5.1 Temporal Multi-Object Tracking (ByteTrack)

- **Role**: Associates bounding boxes across successive video frames using Kalman filter motion state estimation.
- **Capabilities**:
  - Assigns persistent `track_id` to each detected person, chair, or obstacle.
  - Computes velocity vectors to discern if a pedestrian is approaching or moving away.
  - Eliminates single-frame false-positive emergency braking triggers.

### 5.2 Geometric Distance & Proximity Estimation

Single monocular pin-hole camera formula for real-time distance estimation:

$$d = \frac{f \cdot H_{\text{real}}}{h_{\text{pixels}}}$$

Where:

- $f \approx 500\text{ px}$ (Calibrated focal length of the OV2640 VGA camera).
- $H_{\text{real}}$ is reference real-world height ($1.7\text{ m}$ for `person`, $0.85\text{ m}$ for `chair`, $0.75\text{ m}$ for `table`, $2.0\text{ m}$ for `door`, $0.5\text{ m}$ for `obstacle`).
- $h_{\text{pixels}}$ is bounding box pixel height.
- Computation latency: $<0.1\text{ ms}$.

---

## 6. Sub-50ms Emergency Collision Guard & Control Flow

```mermaid
sequenceDiagram
    autonumber
    participant CAM as ESP32-CAM (Node)
    participant AI as FastAPI AI Microservice
    participant ESP as ESP32 DevKit (Drive MCU)
    participant UI as Next.js Dashboard

    CAM->>AI: Stream MJPEG Frame (640x480)
    AI->>AI: TurboJPEG Decode + YOLOv8 Inference (~12-30ms)
    AI->>AI: ByteTrack Association + Depth Calculation (~2ms)

    alt Obstacle Distance < 0.5m (Critical Hazard)
        AI->>ESP: Async POST /control?cmd=stop (Latency < 15ms)
        ESP->>ESP: Set Motor PWM = 0 & Trigger Buzzer Pattern
        AI->>UI: Emit WebSocket Collision Alert & Annotated Frame
        UI->>UI: Flash Red Warning & Log Hazard Event
    else Obstacle Distance >= 0.5m (Nominal / Advisory)
        AI->>UI: Broadcast Live Telemetry & Bounding Boxes
    end
```

---

## 7. Microservice API Specifications

### 7.1 System Health & Diagnostics

- **`GET /healthz`**
  - **Response**:
    ```json
    {
      "status": "healthy",
      "service": "ReckonBot AI Perception Microservice",
      "version": "2.0.0",
      "fps": 28.5,
      "inferenceLatencyMs": 14.2,
      "activeTracker": "ByteTrack",
      "classes": ["person", "obstacle", "chair", "table", "door"],
      "emergencyBrakeThresholdM": 0.5
    }
    ```

### 7.2 Stream & Telemetry Endpoints

- **`GET /api/v1/perception/stream`**: Multipart MJPEG stream rendered with bounding box overlays, track IDs, and distance tags.
- **`GET /api/v1/perception/telemetry`**: Server-Sent Events (SSE) or WebSocket emitting real-time detection JSON payloads.
- **`POST /api/ai/simulate-frame`**: Synthetic frame evaluation endpoint used for automated integration testing and CI/CD validation.

---

## 8. Security, Resilience & Fail-Safe Integration

1. **Multi-Sensor Safety Arbitration**:
   - Software AI Vision Stop ($d < 0.5\text{ m}$) acts as early warning and pre-emptive braking.
   - Hardware HC-SR04 Ultrasonic ($d < 20\text{ cm}$) acts as deterministic local hard brake.
   - 4× IR reflective sensors ($d < 5\text{ cm}$) prevent chassis contact.
2. **Watchdog Heartbeat**:
   - If AI vision stream or network connection drops for $>1000\text{ ms}$, the ESP32 firmware enters a safe hover/stop mode until reconnected.
3. **Endpoint Authentication**:
   - Control endpoints and AI dispatch channels utilize shared secret bearer tokens or private network subnet isolation (`192.168.1.0/24`).

---

## 9. Related Documentation

- [08_ESP32_CAM.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/08_ESP32_CAM.md) — Camera node capture configuration.
- [11_AI_Agent_Workflows.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/11_AI_Agent_Workflows.md) — Autonomous state transitions and decision logic.
- [12_AI_Data_Collection_and_Preprocessing.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/12_AI_Data_Collection_and_Preprocessing.md) — Image dataset curation and augmentations.
- [13_AI_Model_Training_and_FineTuning.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/13_AI_Model_Training_and_FineTuning.md) — Model training, loss functions, and export.
- [27_Model_Drift_and_AI_Monitoring.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/27_Model_Drift_and_AI_Monitoring.md) — Performance drift tracking and MLOps.
