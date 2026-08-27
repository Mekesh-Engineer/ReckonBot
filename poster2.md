<!-- =========================================================================================
     POSTER 2: RECKONBOT — AI & COMPUTER VISION SYSTEM
     Academic Engineering Research Poster
     Project: ReckonBot V2X (GeoPace Edition) — Intelligent Robotic Box Inspection Platform
========================================================================================= -->

# ReckonBot: AI & Computer Vision System for Box and Damaged-Box Detection

## Project Identity

* **Project Title:** Deep Learning-Based Real-Time Visual Perception Pipeline for Parcel Defect Classification and Autonomous Collision Guard in Mobile Robotics
* **Principal Investigators:** Harish G (23EER026), Mekeshkumar M (23EER052), Padmesh S (23EEL130)
* **Faculty Mentor:** Dr. M. Sivachitra, Professor, Department of Electrical & Electronics Engineering
* **Institution:** Kongu Engineering College, Perundurai, Erode – 638052, Tamil Nadu, India
* **Subsystem Focus:** Artificial Intelligence, Computer Vision, Deep Learning, Synthetic Data Augmentation, Temporal Tracking
* **Target Classification:** Intact Parcel (`box`) vs Compromised Cargo (`damaged_box`) & Indoor Obstacle Taxonomy

---

## AI System Introduction

In autonomous warehouse logistics and parcel handling, real-time optical condition inspection is paramount for early anomaly detection. Physical damage during transit—such as box punctures, corner crushing, creasing, and structural deformation—frequently leads to compromised contents and severe inventory loss.

The **ReckonBot AI & Computer Vision System** implements an edge-accelerated deep learning perception engine built on the **Ultralytics YOLOv8** architecture. Decoupled from the low-level drive microcontroller to eliminate compute starvation, the AI engine processes high-framerate VGA video streams, classifies objects across a standardized 8-class taxonomy, tracks entities across successive frames using **ByteTrack**, and computes real-time geometric distances via monocular pinhole depth estimation.

> [!NOTE]
> **Defect Recognition Core:** While standard computer vision datasets focus purely on intact generic objects, ReckonBot specifically trains the neural network to isolate structural defects and deformations in corrugated cardboard packaging, differentiating pristine `box` entities from defective `damaged_box` items.

---

## AI Perception Objectives

1. **High-Precision Parcel Classification:** Accurately differentiate intact containers (`box`) from torn, dented, or crushed containers (`damaged_box`) in cluttered warehouse environments.
2. **Sub-35ms Inference Latency:** Achieve real-time frame processing rates ($\ge 25\text{ FPS}$) across edge GPU / CPU inference runtimes.
3. **Synthetic Data Augmentation:** Compensate for real-world defective box scarcity using advanced geometric and photometric data augmentation techniques.
4. **Monocular Geometric Distance Calculation:** Calculate real-time metric distance ($d$) to detected parcels and pedestrians without requiring expensive LiDAR sensors.
5. **Autonomous Emergency Safety Overrides:** Trigger sub-50ms emergency brake signals directly to the drive microcontroller when obstacles breach critical proximity thresholds ($d < 0.5\text{ m}$).

---

## End-to-End Computer Vision Pipeline

```mermaid
graph LR
    subgraph Data["1. Data Engineering & Augmentation"]
        Raw["Raw Images & Roboflow Datasets"] --> Prep["VGA Preprocessing & BGR->RGB"]
        Prep --> Aug["Synthetic Augmentation (Mosaic, Jitter, Shear)"]
        Aug --> Split["Split (70% Train / 20% Val / 10% Test)"]
    end

    subgraph Training["2. Model Training & Validation"]
        Split --> YOLO_Train["YOLOv8n Training (GPU / Colab)"]
        YOLO_Train --> Loss["Multi-Task Loss (CIoU + DFL + BCE)"]
        Loss --> Val["Validation Benchmark (mAP@50, Precision, Recall)"]
        Val --> Export["Multi-Format Export (ONNX / TFLite FP16)"]
    end

    subgraph Runtime["3. Real-Time Inference & Control"]
        CAM["ESP32-CAM (640x480 MJPEG)"] --> Ingest["PyTurboJPEG Async Decode"]
        Export --> Engine["FastAPI Inference Engine"]
        Ingest --> Engine
        Engine --> ByteTrack["ByteTrack (Persistent Track IDs)"]
        ByteTrack --> Depth["Monocular Depth Engine: d = (f*H)/h"]
        Depth --> Vis["Dashboard Live Annotated Visualizer"]
        Depth --> Safety{"Distance < 0.5m?"}
        Safety -- Yes --> EStop["Async POST /control?cmd=stop"]
        Safety -- No --> Telemetry["Broadcast Detection JSON"]
    end
```

---

## Standardized Class Taxonomy & Dataset Architecture

The perception model is trained on a unified indoor and warehouse navigation dataset encompassing 8 critical semantic classes, with specialized bounding box representations:

| Class ID | Class Semantic Name | Real-World Height Prior ($H_{\text{real}}$) | Primary Operational Role | Autonomous Action Triggered |
| :---: | :--- | :---: | :--- | :--- |
| `0` | **`person`** | $1.70\text{ m}$ | Pedestrian safety & collision avoidance | Throttle speed to 39% (PWM 100), mute horn, auto-brake if $d < 0.5\text{ m}$ |
| `1` | **`chair`** | $0.85\text{ m}$ | Mobile furniture & leg avoidance | Dynamic steering avoidance, prevents wheel-base entanglement |
| `2` | **`table`** | $0.75\text{ m}$ | Overhang obstacle detection | Overrides ultrasonic blind spots caused by thin table legs |
| `3` | **`door`** | $2.00\text{ m}$ | Gateway & corridor navigation | Corridor awareness and entryway transit alignment |
| `4` | **`box`** | $0.50\text{ m}$ | Intact parcel & cargo detection | Proximity warning, inventory tracking, obstacle avoidance |
| `5` | **`cone`** | $0.70\text{ m}$ | Restricted perimeter marking | Zone boundary detection and vehicle path diversion |
| `6` | **`damaged_box`** | $0.50\text{ m}$ | Defective / compromised cargo | Defect classification, condition audit logging, emergency braking |
| `7` | **`fire_extinguisher`** | $0.65\text{ m}$ | Safety landmark recognition | Environmental landmark logging and safety corridor clearance |

---

## Deep Dive: `box` vs `damaged_box` Classes

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PARCEL INTEGRITY TAXONOMY CRITERIA                       │
├──────────────────────────────────────┬──────────────────────────────────────┤
│ 📦 Class: box (Intact / Nominal)     │ ⚠️ Class: damaged_box (Defective)    │
├──────────────────────────────────────┼──────────────────────────────────────┤
│ • Planar, crisp rectilinear edges    │ • Crushed corners or collapsed faces │
│ • Symmetrical aspect ratios          │ • Creased, torn, or punctured walls  │
│ • Uniform surface curvature          │ • Bulging, deformed, or taped bursts │
│ • Normal warehouse pallet stacking   │ • Asymmetrical bounding contours     │
└──────────────────────────────────────┴──────────────────────────────────────┘
```

### 1. `box` (Intact Cargo)
* **Visual Characteristics:** Regular geometric boundaries, parallel edges, flat planar cardboard faces, undamaged commercial tape seals, and standard rectangular aspect ratios.
* **Labeling Standards:** Bounding box encapsulates the complete exterior envelope with minimal background margin.

### 2. `damaged_box` (Compromised / Crushed Cargo)
* **Visual Characteristics:** Irregular convex hulls, collapsed corners, crushed top planes, jagged tears, moisture indentation, or structural bursting under load.
* **Labeling Standards:** The bounding box captures the full deformed perimeter, with defect coordinates prioritized in condition audit logs.

---

## Dataset Structure & Preprocessing Pipeline

### YOLO Dataset Directory Structure
```text
dataset/
├── data.yaml                 # Master class taxonomy & partition pointers
├── images/
│   ├── train/                # 70% Training images (640x480 RGB JPG)
│   ├── val/                  # 20% Validation images
│   └── test/                 # 10% Unbiased holdout benchmark images
└── labels/
    ├── train/                # Normalized YOLO format txt annotations
    ├── val/
    └── test/
```

### Preprocessing Steps
1. **Resolution Normalization:** Native camera frames resized to $640\times 640$ or $640\times 480$ RGB batched tensors.
2. **Channel Re-ordering:** Ingested BGR OpenCV matrices converted to standardized RGB color space.
3. **Pixel Intensity Normalization:** Integer pixel values $[0, 255]$ mapped to floating-point representations $[0.0, 1.0]$.
4. **Bounding Box Normalization:** Center coordinates $(x_c, y_c)$ and dimensions $(w, h)$ normalized relative to frame dimensions.

---

## Synthetic Data Augmentation & Generation

Because damaged parcels occur infrequently during standard operations, synthetic augmentation is critical to eliminate severe class imbalance:

```text
[Raw Clean Box & Damaged Box Samples]
       │
       ├─► 1. Mosaic Augmentation (4-image random quadrant composite)
       ├─► 2. Random Horizontal Flip (p = 0.5)
       ├─► 3. Photometric Color Jitter (Brightness ±20%, Contrast ±20%, HSV-H ±0.015, HSV-S ±0.7)
       ├─► 4. Affine Scaling & Random Crop (0.8x to 1.2x scale, Translate ±10%)
       ├─► 5. Perspective & Shear Distortion (±10° rotation, synthetic deformation)
       └─► 6. Synthetic Defect Overlay (Artificial crease, tear, and puncture masks)
       │
       ▼
[Augmented Balanced Dataset Tensors (3x640x640)]
```

### Data Partitioning Strategy

| Dataset Partition | Proportion | Target Sample Count | Primary Purpose |
| :--- | :---: | :---: | :--- |
| **Training Set** | 70% | ~3,500 images | Optimization of network weights via backpropagation |
| **Validation Set** | 20% | ~1,000 images | Hyperparameter tuning, learning rate scheduling & early stopping |
| **Testing Set (Holdout)** | 10% | ~500 images | Final unbiased evaluation of generalization and defect recall |
| **Total Curated Pool** | 100% | ~5,000 images | Complete balanced 8-class perception pool |

---

## Model Architecture & Loss Optimization

### YOLOv8n Network Topology
* **Backbone:** Modified CSPDarknet53 with **C2f modules** (Cross-Stage Partial bottleneck with two convolutions) maximizing feature reuse and gradient flow while minimizing parameter overhead (~3.2 Million parameters).
* **Neck:** Path Aggregation Network (**PANet**) combining top-down and bottom-up feature pyramid networks for multi-scale object detection.
* **Head:** Decoupled anchor-free detection head separating classification loss from bounding box regression.

```text
Input Frame (640x640x3)
       │
       ▼
[Backbone: CSPDarknet + C2f + SPPF (Spatial Pyramid Pooling Fast)]
       │
       ▼
[Neck: PANet Feature Pyramids (P3, P4, P5 Multi-Scale Feature Maps)]
       │
       ▼
[Decoupled Head: Independent BBox Regression & Class Probabilities]
```

### Multi-Task Loss Formulation
$$\mathcal{L}_{\text{total}} = \lambda_{\text{box}} \mathcal{L}_{\text{CIoU}} + \lambda_{\text{dfl}} \mathcal{L}_{\text{DFL}} + \lambda_{\text{cls}} \mathcal{L}_{\text{BCE}}$$

* **Complete IoU Loss ($\mathcal{L}_{\text{CIoU}}$):** Penalizes bounding box center discrepancy, scale difference, and aspect ratio divergence.
* **Distribution Focal Loss ($\mathcal{L}_{\text{DFL}}$):** Optimizes fine-grained continuous bounding box boundary distributions around target parcel edges.
* **Binary Cross-Entropy ($\mathcal{L}_{\text{BCE}}$):** Multi-label classification loss evaluating class assignment confidence.

### Training Hyperparameters
* **Base Architecture:** YOLOv8n (Lightweight Edge Profile)
* **Image Input Size:** $640\times 640$ pixels
* **Epochs:** 100 (with early stopping patience = 15)
* **Batch Size:** 32
* **Optimizer:** Stochastic Gradient Descent (SGD) with momentum = 0.937
* **Initial Learning Rate ($\text{lr}_0$):** 0.01 (Cosine learning rate decay)
* **Weight Decay:** 0.0005

---

## Temporal Tracking & Geometric Depth Estimation

```mermaid
sequenceDiagram
    autonumber
    participant Frame as ESP32-CAM MJPEG Frame
    participant YOLO as YOLOv8 Detection
    participant Tracker as ByteTrack Multi-Object Tracker
    participant Depth as Monocular Depth Engine
    participant Guard as Collision Guard & Web HUD

    Frame->>YOLO: 640x480 Frame Tensor
    YOLO->>YOLO: Extract BBoxes, Classes & Confidence Scores
    YOLO->>Tracker: Pass Candidate Bounding Boxes
    Tracker->>Tracker: Kalman Filter State Update & Track ID Assignment
    Tracker->>Depth: Forward Bounding Box Pixel Heights (h_px)
    Depth->>Depth: Compute d = (f * H_real) / h_px
    Depth->>Guard: Emit Track ID, Class, BBox, and Distance (meters)
```

### Monocular Pinhole Geometric Distance Formula
Distance to target obstacles and parcels is computed without active infrared or LiDAR sensors using the calibrated pinhole camera model:

$$d = \frac{f \cdot H_{\text{real}}}{h_{\text{pixels}}}$$

Where:
* $d$: Estimated distance in meters from camera optical center to target.
* $f \approx 580\text{ px}$: Calibrated focal length of the OV2640 VGA lens.
* $H_{\text{real}}$: Known physical height prior ($0.50\text{ m}$ for `box` / `damaged_box`, $1.70\text{ m}$ for `person`).
* $h_{\text{pixels}}$: Bounding box pixel height ($y_2 - y_1$).
* **Computation Latency:** $< 0.1\text{ ms}$ per detected object.

---

## AI Experimental Benchmarks & Metrics

| Performance Metric | Evaluation Target | Measured Experimental Result | Metric Role & Definition |
| :--- | :---: | :---: | :--- |
| **Overall Detection Accuracy** | **98.0% [TARGET]** | `[MEASURED / DATA]` | Global multi-class prediction accuracy |
| **mAP@50 (All Classes)** | **> 0.900 [TARGET]** | `[MEASURED / DATA]` | Mean Average Precision at IoU threshold = 0.50 |
| **mAP@50:95 (All Classes)** | **> 0.700 [TARGET]** | `[MEASURED / DATA]` | Strict COCO Mean Average Precision across IoU 0.50:0.95 |
| **Precision (`box`)** | **> 94.0% [TARGET]** | `[MEASURED / DATA]` | True positive ratio for nominal boxes |
| **Recall (`damaged_box`)** | **> 92.0% [TARGET]** | `[MEASURED / DATA]` | Detection sensitivity for defective packages |
| **F1-Score (`damaged_box`)** | **> 0.900 [TARGET]** | `[MEASURED / DATA]` | Harmonic mean of precision and recall |
| **Edge GPU Latency (FP16)** | **< 15 ms [TARGET]** | `[MEASURED / DATA] ms` | NVIDIA TensorRT / CUDA runtime latency |
| **CPU Latency (ONNX)** | **< 35 ms [TARGET]** | `[MEASURED / DATA] ms` | Intel/AMD ONNX Runtime CPU inference |
| **Video Pipeline FPS** | **> 25 FPS [TARGET]** | `[MEASURED / DATA] FPS` | End-to-end frame processing throughput |

> [!IMPORTANT]
> **Experimental Data Notice:** The **98.0% accuracy** represents an established engineering **[TARGET]**. Empirical entries marked `[MEASURED / DATA]` reflect ongoing validation on physical test rigs.

---

## Visualization Specifications & Chart Details

### Figure 1 — AI Perception Pipeline Architecture
* **Type:** Dataflow Schematic
* **Purpose:** Illustrate the complete pipeline from raw camera ingestion to ByteTrack association and distance calculation.
* **Caption:** *Figure 1. Deep learning computer vision pipeline illustrating YOLOv8 multi-class detection, ByteTrack tracking, and monocular distance estimation.*

### Figure 2 — Dataset Class Distribution
* **Type:** Horizontal Bar Chart
* **X-Axis:** Sample Count (Images / Bounding Boxes)
* **Y-Axis:** Semantic Class (`person`, `chair`, `table`, `door`, `box`, `cone`, `damaged_box`, `fire_extinguisher`)
* **Data Specification:**

| Semantic Class | Bounding Box Count | Percentage (%) | Class Role |
| :--- | :---: | :---: | :--- |
| `person` | `[DATA]` | `[VALUE]%` | Obstacle Avoidance |
| `chair` | `[DATA]` | `[VALUE]%` | Furniture Avoidance |
| `table` | `[DATA]` | `[VALUE]%` | Overhang Obstacle |
| `door` | `[DATA]` | `[VALUE]%` | Corridor Navigation |
| `box` | `[DATA]` | `[VALUE]%` | Nominal Cargo |
| `cone` | `[DATA]` | `[VALUE]%` | Perimeter Marker |
| `damaged_box` | `[DATA]` | `[VALUE]%` | Defect Anomaly |
| `fire_extinguisher` | `[DATA]` | `[VALUE]%` | Safety Landmark |
| **Total** | `[DATA]` | **100%** | Unified Dataset |

* **Caption:** *Figure 2. Distribution of annotated bounding box samples across the unified 8-class indoor and cargo dataset.*

### Figure 3 — Training & Validation Loss Curves
* **Type:** Dual-Line Convergence Chart
* **X-Axis:** Epochs ($1 \to 100$)
* **Y-Axis:** Total Multi-Task Loss ($\mathcal{L}_{\text{total}}$)
* **Curves:**
  * Training Loss: Starts at `[DATA]`, converges to `[DATA]`
  * Validation Loss: Starts at `[DATA]`, stabilizes at `[DATA]`
* **Caption:** *Figure 3. Training and validation loss convergence curves over 100 epochs demonstrating robust model fitting without severe overfitting.*

### Figure 4 — Training & Validation Accuracy Curves
* **Type:** Dual-Line Progression Chart
* **X-Axis:** Epochs ($1 \to 100$)
* **Y-Axis:** mAP@50 (%)
* **Curves:**
  * Target Baseline: Horizontal dashed line at `98.0% [TARGET]`
  * Validation mAP@50: Ascends from `[DATA]%` to `[DATA]%`
* **Caption:** *Figure 4. Progression of validation mAP@50 over 100 training epochs towards the 98.0% target benchmark.*

### Figure 5 — Confusion Matrix Placeholder
* **Type:** Normalized Confusion Matrix Heatmap
* **Dimensions:** $8\times 8$ Matrix (Primary focus on `box` vs `damaged_box`)
* **Matrix Data Specification:**

| Actual \ Predicted | `box` | `damaged_box` | `person` | `obstacle / other` |
| :--- | :---: | :---: | :---: | :---: |
| **`box`** | **`[VALUE]`** | `[VALUE]` | `[VALUE]` | `[VALUE]` |
| **`damaged_box`** | `[VALUE]` | **`[VALUE]`** | `[VALUE]` | `[VALUE]` |
| **`person`** | `[VALUE]` | `[VALUE]` | **`[VALUE]`** | `[VALUE]` |
| **`obstacle / other`** | `[VALUE]` | `[VALUE]` | `[VALUE]` | **`[VALUE]`** |

* **Caption:** *Figure 5. Confusion matrix highlighting classification accuracy and cross-class confusion between nominal and damaged boxes.*

### Figure 6 — Precision–Recall Curve
* **Type:** P-R Curve Plot
* **X-Axis:** Recall ($0.0 \to 1.0$)
* **Y-Axis:** Precision ($0.0 \to 1.0$)
* **Data Series:** `box` (AUC = `[DATA]`), `damaged_box` (AUC = `[DATA]`), `All Classes` (AUC = `[DATA]`)
* **Caption:** *Figure 6. Precision-Recall curves evaluating detector trade-offs across individual classes at IoU threshold = 0.50.*

### Figure 7 — Inference Throughput vs Latency Tradeoff
* **Type:** Scatter / Bar Performance Chart
* **X-Axis:** Execution Hardware & Runtime (`NVIDIA TensorRT FP16`, `PyTorch CUDA`, `ONNX Runtime CPU`, `TFLite FP16`)
* **Y-Axis:** Latency (ms) / Throughput (FPS)
* **Data Values:** `[DATA] ms` vs `[DATA] FPS` across runtime configurations
* **Caption:** *Figure 7. Real-time inference latency and framerate throughput across diverse edge compute backends.*

---

## Technical Challenges, Advantages & Limitations

### Technical Challenges
* **Extreme Class Imbalance:** Pristine boxes vastly outnumber damaged packages in real operating facilities, requiring aggressive synthetic augmentation.
* **Variable Ambient Illumination:** Harsh warehouse glare and shadowed aisle corners challenge bounding box boundary segmentation.
* **Motion Blur & Rolling Shutter:** Mobile robot vibrations distort high-frequency frame details during rapid pivot turns.

### Subsystem Advantages
* **Decoupled Architecture:** Inference executes independently on an edge server, eliminating CPU contention on the vehicle's drive MCU.
* **Persistent Tracking:** ByteTrack eliminates single-frame false-positive alarms by maintaining persistent trajectory vectors.
* **Metric Depth Without LiDAR:** Geometric pinhole calculation delivers sub-millisecond distance metrics with zero added sensor payload.

### Subsystem Limitations
* **Fixed Height Assumption:** Monocular depth estimation assumes standard reference object heights; non-standard box dimensions introduce proportional distance errors.
* **Severe Occlusion Sensitivity:** Heavily stacked or occluded damaged boxes ($>60\%$ occlusion) may experience reduced confidence scores.

---

## Future AI Improvements & Roadmap

1. **Onboard NPU Quantization:** Quantize YOLOv8 weights into INT8 format for direct execution on onboard neural accelerators (ESP32-S3 / K210).
2. **3D Oriented Bounding Boxes:** Transition from 2D axis-aligned boxes to 3D oriented bounding bounding boxes to estimate parcel volume and tilt angles.
3. **Unsupervised Defect Segmentation:** Implement zero-shot visual anomaly segmentation (e.g., FastSAM / PatchCore) to localize novel packaging defects without explicit supervised annotations.

---

## Research Contribution

* Formulated a specialized dataset curation and synthetic augmentation pipeline specifically tuned for industrial packaging anomaly detection (`box` vs `damaged_box`).
* Successfully validated an end-to-end integration coupling real-time YOLOv8 perception with ByteTrack temporal tracking and monocular distance estimation over live Wi-Fi MJPEG video streams.

---

## References

1. Jocher, G., Chaurasia, A., & Qiu, J. (2023). *Ultralytics YOLOv8* (Version 8.0.0) [Computer software]. https://github.com/ultralytics/ultralytics
2. Zhang, Y., Sun, P., Dong, Y., et al. (2022). *ByteTrack: Multi-Object Tracking by Associating Every Detection Box*. European Conference on Computer Vision (ECCV).
3. Redmon, J., Divvala, S., Girshick, R., & Farhadi, A. (2016). *You Only Look Once: Unified, Real-Time Object Detection*. IEEE CVPR.
4. Lin, T. Y., Goyal, P., Girshick, R., He, K., & Dollár, P. (2017). *Focal Loss for Dense Object Detection*. IEEE ICCV.
5. Shorten, C., & Khoshgoftaar, T. M. (2019). *A survey on Image Data Augmentation for Deep Learning*. Journal of Big Data, 6(1), 1-48.
6. `[ADDITIONAL REFERENCES TO BE VERIFIED FROM FINAL PROJECT REPORT]`
