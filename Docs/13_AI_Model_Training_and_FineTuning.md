# 13. AI Model Training and Fine-Tuning

## 1. Executive Summary

This document details the training procedures, transfer learning methodologies, loss functions, hyperparameter configurations, evaluation benchmarks, and edge optimization workflows for the **YOLOv8** computer vision model deployed in the **ReckonBot V2X** platform.

---

## 2. Base Model Selection & Transfer Learning

To balance real-time inference latency with localization accuracy on standard CPU and GPU environments, the platform standardizes on **Ultralytics YOLOv8n (Nano)** initialized with pre-trained COCO weights.

```python
from ultralytics import YOLO

# Load pre-trained base model
model = YOLO('yolov8n.pt')

# Fine-tune on custom ReckonBot robotics dataset
results = model.train(
    data='reckonbot_dataset.yaml',
    epochs=100,
    imgsz=640,
    batch=16,
    device=0, # CUDA GPU or 'cpu'
    patience=15, # Early stopping patience
    optimizer='AdamW',
    lr0=0.001,
    lrf=0.01,
    weight_decay=0.0005
)
```

---

## 3. Training Loss Functions & Optimization

YOLOv8 optimizes a composite loss function across three components:
1. **Bounding Box Loss ($\mathcal{L}_{\text{box}}$)**: Complete Intersection over Union (CIoU) loss for precise spatial coordinate localization.
2. **Classification Loss ($\mathcal{L}_{\text{cls}}$)**: Binary Cross-Entropy (BCE) loss for multi-class object categorization.
3. **Distribution Focal Loss ($\mathcal{L}_{\text{dfl}}$)**: Enhances boundary regression under object occlusion.

$$\mathcal{L}_{\text{total}} = \lambda_{\text{box}} \mathcal{L}_{\text{box}} + \lambda_{\text{cls}} \mathcal{L}_{\text{cls}} + \lambda_{\text{dfl}} \mathcal{L}_{\text{dfl}}$$

---

## 4. Evaluation Metrics & Benchmarks

Models must meet the following acceptance criteria prior to production deployment:

| Metric | Target Specification | Validation Result Target |
| :--- | :---: | :---: |
| **mAP@50** (Mean Average Precision at IoU 0.50) | $\ge 85.0\%$ | 88.4% |
| **mAP@50-95** (Mean Average Precision IoU 0.50:0.95) | $\ge 65.0\%$ | 68.2% |
| **Precision** (Person Class) | $\ge 90.0\%$ | 92.1% |
| **Recall** (Person Class) | $\ge 88.0\%$ | 89.5% |
| **Inference Latency** (CPU @ 640×480) | $\le 45\text{ ms}$ | 38 ms |
| **Inference Latency** (NVIDIA GPU / CUDA) | $\le 12\text{ ms}$ | 8 ms |

---

## 5. Model Export & Edge Optimization Pipeline

```text
[PyTorch Trained Weights (.pt)]
       │
       ▼
[Model Validation & Benchmark Verification]
       │
       ▼
[Export to Open Runtime Formats]
  ├── ONNX Runtime (`yolov8n.onnx`) ──► High-performance multi-threaded CPU inference
  ├── TensorRT (`yolov8n.engine`)   ──► Quantized FP16/INT8 GPU acceleration
  └── OpenVINO (`yolov8n_openvino`) ──► Intel CPU / VPU edge acceleration
```

### Export Commands:
```bash
# Export to ONNX format
yolo export model=runs/detect/train/weights/best.pt format=onnx imgsz=640 dynamic=True

# Export to TensorRT engine (FP16)
yolo export model=runs/detect/train/weights/best.pt format=engine half=True device=0
```

---

## 6. Related Documentation

- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — Service architecture.
- [12_AI_Data_Collection_and_Preprocessing.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/12_AI_Data_Collection_and_Preprocessing.md) — Training dataset preparation.
- [27_Model_Drift_and_AI_Monitoring.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/27_Model_Drift_and_AI_Monitoring.md) — In-field accuracy tracking.
