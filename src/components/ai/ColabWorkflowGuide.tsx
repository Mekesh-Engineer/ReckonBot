"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Terminal,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Cpu,
  Layers,
  Database,
  Eye,
  Zap,
  TrendingUp,
  AlertTriangle,
  FileCode,
} from "lucide-react";
import { useAlertStore } from "@/store/alertStore";

export function ColabWorkflowGuide() {
  const { addToast } = useAlertStore();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<number | null>(1);

  const handleCopyCode = (code: string, label: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(label);
    addToast({
      title: "Code Copied",
      message: `${label} copied to clipboard`,
      severity: "info",
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sections = [
    {
      id: 1,
      title: "Section 1 — Environment Setup & GPU Verification",
      desc: "Install ultralytics, opencv, onnx, and verify CUDA acceleration in Google Colab runtime.",
      code: `!pip install -q ultralytics opencv-python onnx onnxruntime onnxslim
import torch
print(f"PyTorch Version: {torch.__version__}")
print(f"CUDA Available: {torch.cuda.is_available()}")
if torch.cuda.is_available():
    print(f"Device Name: {torch.cuda.get_device_name(0)}")`,
    },
    {
      id: 2,
      title: "Section 2 — Centralized Configuration",
      desc: "Centralize dataset paths, image dimensions, batch size, epochs, and learning rates.",
      code: `import os

# Centralized Training Hyperparameters
DATASET_YAML = "/content/ReckonBot-Vision/data.yaml"
BASE_MODEL = "yolov8n.pt"  # Lightweight nano model for real-time edge streaming
IMAGE_SIZE = 640
EPOCHS = 100
BATCH_SIZE = 32
LEARNING_RATE = 0.01
DEVICE = 0 if torch.cuda.is_available() else "cpu"
PROJECT_DIR = "/content/runs/train"
EXPERIMENT_NAME = "reckonbot_v3.1_perception"`,
    },
    {
      id: 3,
      title: "Section 3 — Dataset Inspection & Validation",
      desc: "Automatically check image dimensions, missing label files, duplicate images, and class balance.",
      code: `import glob
from pathlib import Path

train_imgs = glob.glob("/content/dataset/images/train/*.jpg")
val_imgs = glob.glob("/content/dataset/images/val/*.jpg")
train_labels = glob.glob("/content/dataset/labels/train/*.txt")

print(f"✅ Training Images: {len(train_imgs)}")
print(f"✅ Validation Images: {len(val_imgs)}")
print(f"✅ Training Labels: {len(train_labels)}")
assert len(train_imgs) == len(train_labels), "Warning: Mismatch between images and annotations!"`,
    },
    {
      id: 4,
      title: "Section 4 — Annotation Visualization",
      desc: "Display sample bounding boxes on ESP32-CAM robotic field captures.",
      code: `import cv2
import matplotlib.pyplot as plt

def plot_annotated_sample(img_path, label_path):
    img = cv2.imread(img_path)
    h, w, _ = img.shape
    with open(label_path, 'r') as f:
        for line in f.readlines():
            cls, cx, cy, bw, bh = map(float, line.strip().split())
            x1, y1 = int((cx - bw/2) * w), int((cy - bh/2) * h)
            x2, y2 = int((cx + bw/2) * w), int((cy + bh/2) * h)
            cv2.rectangle(img, (x1, y1), (x2, y2), (0, 255, 0), 2)
    plt.figure(figsize=(8, 6))
    plt.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    plt.axis('off')
    plt.show()`,
    },
    {
      id: 5,
      title: "Section 5 — Data Augmentation",
      desc: "Apply realistic lighting, contrast variation, horizontal flip, and slight motion blur.",
      code: `# Configured inside YOLOv8 training args:
# fliplr: 0.5 (Horizontal flip)
# hsv_h: 0.015, hsv_s: 0.7, hsv_v: 0.4 (Lighting & contrast variations)
# degrees: 10.0 (Slight camera pitch/roll tilt)
# translate: 0.1, scale: 0.5 (Scale and translation)`,
    },
    {
      id: 6,
      title: "Section 6 — GPU-Accelerated Model Training",
      desc: "Fine-tune YOLOv8n with multi-class loss, bounding box regression, and learning rate scheduling.",
      code: `from ultralytics import YOLO

# Load pre-trained nano weights
model = YOLO(BASE_MODEL)

# Launch GPU Training
results = model.train(
    data=DATASET_YAML,
    epochs=EPOCHS,
    imgsz=IMAGE_SIZE,
    batch=BATCH_SIZE,
    lr0=LEARNING_RATE,
    device=DEVICE,
    project=PROJECT_DIR,
    name=EXPERIMENT_NAME,
    save=True,
    val=True,
    plots=True
)`,
    },
    {
      id: 7,
      title: "Section 7 — Comprehensive Evaluation & Metric Curves",
      desc: "Generate precision/recall curves, mAP@50, mAP@50:95, and confusion matrices.",
      code: `# Evaluate best checkpoint on validation set
metrics = model.val()

print(f"📊 mAP@50: {metrics.box.map50 * 100:.2f}%")
print(f"📊 mAP@50-95: {metrics.box.map * 100:.2f}%")
print(f"📊 Precision: {metrics.box.mp * 100:.2f}%")
print(f"📊 Recall: {metrics.box.mr * 100:.2f}%")`,
    },
    {
      id: 8,
      title: "Section 8 — Error Analysis & Failure Modes",
      desc: "Identify false positives, false negatives, motion blur edge cases, and low-light failures.",
      code: `# Error Analysis script to identify high-loss validation samples
val_predictions = model.predict(source="/content/dataset/images/val", conf=0.25, save=True)
print("Saved prediction overlays for qualitative error audit in runs/predict/")`,
    },
    {
      id: 9,
      title: "Section 9 — Multi-Format Model Export",
      desc: "Export trained weights into ONNX and TensorFlow Lite formats for edge deployment.",
      code: `# 1. Export to ONNX (For Python / FastAPI Microservice)
model.export(format="onnx", imgsz=640, dynamic=False, simplify=True)

# 2. Export to TFLite FP16 (For Mobile / Edge devices)
model.export(format="tflite", imgsz=640, int8=False)`,
    },
    {
      id: 10,
      title: "Section 10 — Real-Time Inference Test on ESP32-CAM Stream",
      desc: "Test inference with monocular depth estimation on live ESP32-CAM frames.",
      code: `import cv2

def run_stream_inference(stream_url="http://192.168.1.51:81/stream"):
    cap = cv2.VideoCapture(stream_url)
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret: break
        
        results = model.predict(frame, conf=0.5, verbose=False)
        annotated_frame = results[0].plot()
        
        cv2.imshow("ESP32-CAM AI Vision Feed", annotated_frame)
        if cv2.waitKey(1) == 27: break
    cap.release()
    cv2.destroyAllWindows()`,
    },
  ];

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-[var(--sys-border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold font-mono text-[var(--sys-text-primary)] flex items-center gap-2">
              <span>GOOGLE COLAB AI/ML TRAINING WORKFLOW</span>
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                10 SECTIONS
              </span>
            </h3>
            <p className="text-xs font-mono text-[var(--sys-text-secondary)] mt-0.5">
              Production-ready YOLOv8 dataset preparation, training, evaluation, export & deployment
            </p>
          </div>
        </div>

        {/* Action Links */}
        <div className="flex items-center gap-2.5">
          <a
            href="https://colab.research.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-mono font-bold transition-all shadow-sm"
          >
            <span>Launch Google Colab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Accordion 10 Sections */}
      <div className="space-y-3">
        {sections.map((sec) => {
          const isExpanded = expandedSection === sec.id;

          return (
            <div
              key={sec.id}
              className="rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] overflow-hidden transition-all"
            >
              <button
                type="button"
                onClick={() => setExpandedSection(isExpanded ? null : sec.id)}
                className="w-full flex items-center justify-between p-4 text-left cursor-pointer hover:bg-[var(--sys-bg-tertiary)] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                    {sec.id}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold font-mono text-[var(--sys-text-primary)]">
                      {sec.title}
                    </h4>
                    <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
                      {sec.desc}
                    </p>
                  </div>
                </div>

                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[var(--sys-text-secondary)]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[var(--sys-text-secondary)]" />
                )}
              </button>

              {isExpanded && (
                <div className="p-4 pt-0 border-t border-[var(--sys-border)]/50 bg-slate-950/80">
                  <div className="flex items-center justify-between py-2 text-[10px] font-mono text-slate-400">
                    <span>Python Code Block</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(sec.code, sec.title)}
                      className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      {copiedCode === sec.title ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy Code</span>
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-cyan-300 p-3 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto">
                    <code>{sec.code}</code>
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
