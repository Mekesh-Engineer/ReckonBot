"""
Training & Fine-Tuning Pipeline for ReckonBot Computer Vision Model.
Supports Google Colab, Kaggle GPU, and local CUDA environments with Ultralytics YOLOv8s.
"""

import os
import argparse
from ultralytics import YOLO


def train_model(
    data_yaml: str = "data.yaml",
    base_model: str = "yolov8s.pt",
    epochs: int = 100,
    imgsz: int = 640,
    batch: int = 16,
    device: str = "0",
    project_name: str = "ReckonBot_Vision",
    run_name: str = "train_v3.2",
):
    print("=" * 70)
    print("🚀 RECKONBOT VISION MODEL TRAINING PIPELINE")
    print(f"  • Base Model : {base_model}")
    print(f"  • Data Config: {data_yaml}")
    print(f"  • Epochs     : {epochs}")
    print(f"  • Image Size : {imgsz}")
    print(f"  • Batch Size : {batch}")
    print(f"  • Device     : {device}")
    print("=" * 70)

    model = YOLO(base_model)

    results = model.train(
        data=data_yaml,
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        device=device,
        project=project_name,
        name=run_name,
        patience=20,
        save=True,
        plots=True,
        optimizer="auto",
        lr0=0.01,
        lrf=0.01,
        box=7.5,
        cls=0.5,
        dfl=1.5,
    )

    print("\n[✓] Training complete. Exporting validation metrics...")
    metrics = model.val()
    print(f"  mAP50-95 : {metrics.box.map:.4f}")
    print(f"  mAP50    : {metrics.box.map50:.4f}")
    print(f"  Precision: {metrics.box.mp:.4f}")
    print(f"  Recall   : {metrics.box.mr:.4f}")

    print("\n[✓] Exporting deployment formats (ONNX)...")
    model.export(format="onnx", imgsz=imgsz, dynamic=True)

    print(f"\n✨ Output model saved to: runs/detect/{run_name}/weights/best.pt")
    print("   Copy this to ai-service/app/models/reckonbot_edge_deployment/ReckonBot-V2.pt for deployment.")
    print("=" * 70)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ReckonBot Training Script")
    parser.add_argument("--data", default="data.yaml", help="Path to data.yaml")
    parser.add_argument("--base", default="yolov8s.pt", help="Base model weights")
    parser.add_argument("--epochs", type=int, default=100, help="Training epochs")
    parser.add_argument("--imgsz", type=int, default=640, help="Image resolution")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    parser.add_argument("--device", default="0", help="CUDA device index or 'cpu'")
    args = parser.parse_args()

    train_model(
        data_yaml=args.data,
        base_model=args.base,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
    )
