# 🤖 ReckonBot Perception Guard — AI Engine Microservice (v2.0)

Production-grade Computer Vision and AI Perception Engine for the **ReckonBot V2X / GeoPace Edition** autonomous robotics platform.

---

## 🎯 System Architecture Overview

The ReckonBot AI Engine is a high-throughput, decoupled microservice that integrates the custom-trained YOLOv8s object detection model (`ReckonBot-V2.pt`), monocular pinhole geometric depth estimation, multi-object temporal tracking, and multi-sensor safety evaluation.

```
┌─────────────────┐       Raw MJPEG (640x480)       ┌──────────────────────────────┐
│  ESP32-CAM Node │ ──────────────────────────────> │   CameraStream Ingestion     │
└─────────────────┘                                 └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │ Preprocessor (RGB/Letterbox) │
                                                    └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
┌──────────────────────────────┐                    ┌──────────────────────────────┐
│  ReckonBot-V2.pt (YOLOv8s)   │ ─────────────────> │   Inference Engine (PyTorch) │
└──────────────────────────────┘                    └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │ Temporal Multi-Object Tracker│
                                                    └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │ Monocular Depth Estimator    │
                                                    │ d = (f * H_real) / h_pixels  │
                                                    └──────────────┬───────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │  AI Safety State Machine     │
                                                    │  (MONITORING / HAZARD / STOP)│
                                                    └──────┬────────────────┬──────┘
                                                           │                │
                        Emergency Stop (< 0.50m)           │                │ Annotated MJPEG & Telemetry
                                                           ▼                ▼
                                                    ┌─────────────┐  ┌──────────────────┐
                                                    │ ESP32 DevKit│  │ Next.js Cockpit /│
                                                    │ (Auto-Brake)│  │ Express Gateway  │
                                                    └─────────────┘  └──────────────────┘
```

---

## 🏷️ Verified Model Taxonomy (6 Classes)

The engine uses the trained YOLOv8s weights at `app/models/reckonbot_edge_deployment/ReckonBot-V2.pt` (11.14M parameters) with the exact class registry:

| Class ID | Class Label | Display Name | Semantic Category | Height Prior ($H$) | Default Severity | Safety Policy |
|:---:|:---|:---|:---|:---:|:---:|:---|
| **0** | `female` | Person (Female) | Pedestrian | $1.65\text{ m}$ | `warning` | Speed Restrict & Auto-Brake |
| **1** | `male` | Person (Male) | Pedestrian | $1.75\text{ m}$ | `warning` | Speed Restrict & Auto-Brake |
| **2** | `table` | Table / Workbench | Furniture | $0.75\text{ m}$ | `warning` | Proximity Avoidance |
| **3** | `door` | Door / Entryway | Navigation | $2.00\text{ m}$ | `info` | Corridor Alignment |
| **4** | `box` | Intact Package | Cargo | $0.50\text{ m}$ | `info` | Cargo Logging & Avoidance |
| **5** | `damaged_box` | Damaged Package | Defect Anomaly | $0.50\text{ m}$ | `critical` | Defect Flag & Auto-Brake |

---

## 📐 Monocular Geometric Depth Estimation

Distance ($d$) from the camera optical center to the obstacle is derived from the calibrated pinhole camera model:

$$d = \frac{f \cdot H_{\text{real}}}{h_{\text{pixels}}}$$

Where:
* $f = 500.0\text{ px}$ (Calibrated focal length for OV2640 VGA lens)
* $H_{\text{real}}$ = Real-world physical height prior for the detected class (meters)
* $h_{\text{pixels}}$ = Bounding box pixel height $(y_2 - y_1)$

---

## 🛡️ Multi-Tier Safety & Emergency Braking

* **Nominal Zone ($d > 1.50\text{m}$):** Normal operational speed.
* **Warning Zone ($0.50\text{m} < d \le 1.50\text{m}$):** Advisory visual/audio caution.
* **Critical Hazard Zone ($d \le 0.50\text{m}$ OR `damaged_box` in path):** Asynchronous auto-brake signal dispatched to the ESP32 DevKit MCU (`GET /control?cmd=stop&pwm=0`) within $< 50\text{ms}$.

---

## 🚀 Quick Start & Development

### 1. Run with `uv` (Recommended)
```bash
cd ai-service
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2. Validate Model Weights
```bash
uv run python scripts/validate_model.py
```

### 3. Run Benchmark Suite
```bash
uv run python scripts/benchmark.py 50
```

### 4. Run Automated Test Suite
```bash
uv run pytest tests/ -v
```

---

## 📡 REST API & Streaming Endpoints

| Method | Endpoint | Description |
|:---|:---|:---|
| `GET` | `/healthz` | Overall service health, FPS, and model status |
| `GET` | `/api/v1/ai/status` | Comprehensive operational status |
| `GET` | `/api/v1/ai/model` | Active YOLOv8 model metadata and class mapping |
| `GET` | `/api/v1/ai/classes` | Full 6-class taxonomy registry with priors |
| `POST` | `/api/v1/ai/infer` | Single-image upload inference (multipart/form-data) |
| `POST` | `/api/ai/simulate-frame` | CI/CD simulation test endpoint |
| `GET` | `/api/v1/perception/stream` | Real-time tactical annotated MJPEG video stream |
| `GET` | `/api/v1/perception/telemetry` | 10Hz Server-Sent Events (SSE) telemetry feed |
| `WS` | `/ws/detections` | 10Hz WebSocket detection stream |
| `GET` | `/metrics` | Statistical latency distribution (P50/P95/P99) |

---

## 🐳 Docker Deployment

### CPU Container:
```bash
docker build -t reckonbot-ai-engine:latest -f Dockerfile .
docker run -d -p 8000:8000 --name reckonbot-ai reckonbot-ai-engine:latest
```

### GPU (NVIDIA CUDA) Accelerated Container:
```bash
docker build -t reckonbot-ai-engine:gpu -f Dockerfile.gpu .
docker run -d --gpus all -p 8000:8000 --name reckonbot-ai reckonbot-ai-engine:gpu
```
