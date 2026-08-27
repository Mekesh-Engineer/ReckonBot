"""
Model Validation Script for ReckonBot AI Engine.
Validates model weights, architecture, class names, and sample inference.
"""

import sys
import os
import time
import numpy as np

# Ensure UTF-8 output on Windows consoles
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

# Ensure ai-service root is in Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.config import settings
from app.model.manager import model_manager
from app.model.inference import inference_engine
from app.model.registry import CLASS_REGISTRY


def validate_model():
    print("=" * 70)
    print("[*] RECKONBOT AI ENGINE - MODEL VALIDATION SUITE")
    print("=" * 70)

    # 1. Check file existence
    print(f"\n[1/5] Checking model file path: {settings.MODEL_PATH}")
    resolved = model_manager._resolve_model_path(settings.MODEL_PATH)
    if not os.path.exists(resolved):
        print(f"[X] ERROR: Model file not found at: {resolved}")
        sys.exit(1)
    file_size_mb = os.path.getsize(resolved) / (1024 * 1024)
    print(f"  [OK] Model file located: {resolved} ({file_size_mb:.2f} MB)")

    # 2. Load Model into ModelManager
    print("\n[2/5] Loading model into memory and warming up...")
    start_load = time.time()
    success = model_manager.initialize(resolved)
    load_time_s = time.time() - start_load

    if not success or not model_manager.is_loaded:
        print(f"[X] ERROR: Failed to load model: {model_manager.load_error}")
        sys.exit(1)
    print(f"  [OK] Loaded successfully in {load_time_s:.2f}s on device '{model_manager.active_device}'")
    print(f"  [OK] Parameter count: {model_manager.total_parameters:,}")

    # 3. Validate Class Taxonomy
    print("\n[3/5] Validating class mappings against trained weights...")
    print(f"  Model Classes ({len(model_manager.classes)}): {model_manager.classes}")
    print(f"  Class ID Map: {model_manager.class_mapping}")

    for idx, name in model_manager.class_mapping.items():
        if name in CLASS_REGISTRY:
            meta = CLASS_REGISTRY[name]
            print(f"  [OK] Class {idx}: '{name}' -> Semantic: {meta.semantic_type}, Height Prior: {meta.real_height_m}m, Severity: {meta.default_severity}")
        else:
            print(f"  [WARN] Class {idx}: '{name}' (Using fallback default metadata)")

    # 4. Perform Single Synthetic Forward Pass
    print("\n[4/5] Running single synthetic forward inference pass (640x480)...")
    test_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    test_frame[100:300, 200:400] = (200, 150, 50)  # Draw mock shape

    raw_dets, latency_ms = inference_engine.predict(test_frame)
    print(f"  [OK] Forward pass completed in: {latency_ms:.2f} ms")
    print(f"  [OK] Raw detections found: {len(raw_dets)}")

    # 5. Metadata Schema Export
    print("\n[5/5] Exporting metadata schema verification...")
    meta = model_manager.get_metadata()
    print(f"  [OK] Model Name: {meta.model_name}")
    print(f"  [OK] Framework: {meta.framework}")
    print(f"  [OK] Input Resolution: {meta.input_resolution}")
    print(f"  [OK] Warmup Status: {meta.is_warmed_up}")

    print("\n" + "=" * 70)
    print("[SUCCESS] MODEL VALIDATION PASSED SUCCESSFULLY")
    print("=" * 70)


if __name__ == "__main__":
    validate_model()
