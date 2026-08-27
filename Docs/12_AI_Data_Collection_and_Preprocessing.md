# 12. AI Data Collection and Preprocessing

## 1. Executive Summary

This document specifies the data engineering pipeline, image collection protocols, annotation standards, image preprocessing transformations, and dataset augmentation strategies required to train and fine-tune the computer vision models for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Dataset Collection Protocols

To ensure robust object and living-person detection across real-world deployment environments (college campuses, dispensary corridors, pathways, parking lots), the dataset must capture realistic operational conditions:

### 2.1 Environmental Diversity Matrix
- **Lighting Conditions**: Direct sunlight (high contrast / harsh shadows), indoor fluorescent lighting, low-light dusk/dawn conditions, and artificial outdoor night lighting.
- **Surface Textures**: Smooth polished tile, asphalt pathways, paving bricks, and outdoor gravel/grass boundaries.
- **Obstacle Variations**: Standard traffic cones (orange/white), construction barricades, low wall partitions, parked bicycles, carts, and moving pedestrians in varied clothing.

### 2.2 Image Capture Parameters
- **Source Hardware**: Captured directly from the vehicle's mounted **ESP32-CAM (OV2640 sensor)** at an elevated forward angle.
- **Resolution**: Native VGA ($640\times 480$ pixels) in JPEG format.
- **Frame Selection**: Extracted from continuous video feeds at 2 FPS to minimize redundant, highly-correlated adjacent frames.

---

## 3. Data Annotation & Labeling Standards

Datasets follow the standard **YOLO bounding box annotation format**:

$$\langle\text{class\_id}\rangle\quad\langle x_{\text{center}}\rangle\quad\langle y_{\text{center}}\rangle\quad\langle\text{width}\rangle\quad\langle\text{height}\rangle$$

Where all coordinates are normalized between $0.0$ and $1.0$ relative to the image dimensions.

### Target Classes:
1. `0: person` — Living individuals, pedestrians, operators, wheelchair users.
2. `1: obstacle_cone` — Safety cones, bollards, marker pylons.
3. `2: obstacle_barrier` — Physical barricades, fences, partition walls.
4. `3: vehicle` — Campus service carts, bicycles, passenger cars.

---

## 4. Preprocessing & Data Augmentation Pipeline

```text
[Raw OV2640 VGA Frame (640x480)]
       │
       ▼
[Image Normalization & BGR->RGB Conversion]
       │
       ▼
[Data Augmentations]
  ├── Mosaic Augmentation (4-image blending)
  ├── Random Horizontal Flip (p = 0.5)
  ├── Color Jitter (Brightness ±20%, Contrast ±20%, Saturation ±20%)
  ├── Random Scaling & Cropping (0.8x to 1.2x scale)
  └── Perspective / Shear Distortion (±10°)
       │
       ▼
[Batched Tensors (3x640x480)] ──► Ready for YOLOv8 Training
```

---

## 5. Dataset Partitioning Strategy

| Dataset Split | Proportion | Sample Count Target | Description |
| :--- | :---: | :---: | :--- |
| **Training Set** | 70% | ~3,500 images | Primary model weight optimization |
| **Validation Set** | 20% | ~1,000 images | Hyperparameter tuning & early stopping evaluation |
| **Test Set (Holdout)** | 10% | ~500 images | Final unbiased generalization benchmark |

---

## 6. Related Documentation

- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — Subsystem architecture.
- [13_AI_Model_Training_and_FineTuning.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/13_AI_Model_Training_and_FineTuning.md) — Model training procedures.
- [27_Model_Drift_and_AI_Monitoring.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/27_Model_Drift_and_AI_Monitoring.md) — Drift detection and dataset retraining.
