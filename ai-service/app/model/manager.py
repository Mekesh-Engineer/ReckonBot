"""
Model Manager Singleton for ReckonBot AI Engine.
Manages model lifecycle: single load at startup, warmup, device selection,
metadata inspection, and graceful error handling.
"""

import os
import time
import torch
import numpy as np
from typing import Optional, Dict, Any, List
from ..core.config import settings
from ..core.logging import get_logger
from ..schemas.health import ModelMetadata

logger = get_logger("model_manager")


class ModelManager:
    _instance: Optional["ModelManager"] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ModelManager, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self.model = None
        self.is_loaded: bool = False
        self.is_warmed_up: bool = False
        self.active_device: str = "cpu"
        self.active_model_path: str = ""
        self.model_name: str = ""
        self.architecture: str = "YOLOv8s"
        self.classes: List[str] = []
        self.class_mapping: Dict[int, str] = {}
        self.total_parameters: int = 0
        self.load_error: Optional[str] = None
        self._initialized = True

    def initialize(self, model_path: Optional[str] = None) -> bool:
        """Loads the model and performs warmup once at startup."""
        target_path = model_path or settings.MODEL_PATH
        return self.load_model(target_path)

    def _resolve_model_path(self, path_str: str) -> str:
        """Finds the model file across multiple candidate directory roots."""
        base_name = os.path.basename(path_str)
        candidates = [
            path_str,
            os.path.join(os.getcwd(), path_str),
            os.path.join(os.path.dirname(__file__), "..", "models", "reckonbot_edge_deployment", base_name),
            os.path.join(os.path.dirname(__file__), "..", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.path.dirname(__file__), "..", "models", base_name),
            os.path.join(os.path.dirname(__file__), "..", "models", "ReckonBot-V2.pt"),
            os.path.join(os.path.dirname(__file__), "..", "..", "app", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.getcwd(), "ai-service", "app", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.getcwd(), "app", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            # Backward-compatibility fallbacks
            os.path.join(os.path.dirname(__file__), "..", "models", "ReckonBot.pt"),
            os.path.join(os.path.dirname(__file__), "..", "..", "app", "models", "ReckonBot.pt"),
            os.path.join(os.getcwd(), "ai-service", "app", "models", "ReckonBot.pt"),
            os.path.join(os.getcwd(), "app", "models", "ReckonBot.pt"),
        ]
        for c in candidates:
            if os.path.exists(c) and os.path.isfile(c):
                return os.path.abspath(c)
        return path_str

    def load_model(self, model_path: str) -> bool:
        """Loads model weights into memory and assigns target device."""
        resolved_path = self._resolve_model_path(model_path)
        logger.info(f"Initiating model load from: {resolved_path}")

        try:
            from ultralytics import YOLO

            # Determine device
            if settings.MODEL_DEVICE == "auto":
                self.active_device = "cuda" if torch.cuda.is_available() else "cpu"
            else:
                self.active_device = settings.MODEL_DEVICE

            # Load model
            self.model = YOLO(resolved_path)
            self.active_model_path = resolved_path
            self.model_name = os.path.basename(resolved_path)

            # Read class names directly from trained model metadata
            if hasattr(self.model, "names") and self.model.names:
                self.class_mapping = {int(k): str(v) for k, v in self.model.names.items()}
                self.classes = [self.class_mapping[i] for i in sorted(self.class_mapping.keys())]
            else:
                self.classes = ["female", "male", "table", "door", "box", "damaged_box"]
                self.class_mapping = {i: c for i, c in enumerate(self.classes)}

            # Read parameters count
            if hasattr(self.model, "model") and hasattr(self.model.model, "parameters"):
                self.total_parameters = sum(p.numel() for p in self.model.model.parameters())
            else:
                self.total_parameters = 11137922

            self.is_loaded = True
            self.load_error = None
            logger.info(
                f"✅ Model '{self.model_name}' successfully loaded on device '{self.active_device}'. "
                f"Classes: {self.classes} (Params: {self.total_parameters:,})"
            )

            # Execute automatic warmup
            self.warmup()
            return True

        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)
            logger.error(f"❌ Failed to load model from '{resolved_path}': {e}")
            return False

    def warmup(self, passes: int = 2):
        """Warms up the loaded model with dummy tensors to eliminate first-frame latency."""
        if not self.is_loaded or self.model is None:
            logger.warning("Warmup skipped: Model is not loaded")
            return

        logger.info(f"🔥 Warming up model with dummy {settings.IMAGE_SIZE}x{settings.IMAGE_SIZE} frame...")
        try:
            dummy_frame = np.zeros((settings.IMAGE_SIZE, settings.IMAGE_SIZE, 3), dtype=np.uint8)
            start_t = time.time()
            for _ in range(passes):
                _ = self.model.predict(
                    source=dummy_frame,
                    device=self.active_device,
                    conf=settings.CONFIDENCE_THRESHOLD,
                    iou=settings.IOU_THRESHOLD,
                    imgsz=settings.IMAGE_SIZE,
                    verbose=False,
                )
            warmup_ms = (time.time() - start_t) * 1000.0
            self.is_warmed_up = True
            logger.info(f"✅ Model warmup complete ({warmup_ms:.1f}ms total)")
        except Exception as e:
            logger.warning(f"⚠️ Warmup encountered an issue (non-fatal): {e}")

    def get_metadata(self) -> ModelMetadata:
        """Returns structured metadata describing the loaded model."""
        return ModelMetadata(
            model_name=self.model_name or "ReckonBot-V2.pt",
            model_path=self.active_model_path,
            framework=settings.MODEL_BACKEND,
            architecture=self.architecture,
            classes_count=len(self.classes),
            classes=self.classes,
            class_mapping=self.class_mapping,
            input_resolution=[settings.IMAGE_SIZE, settings.IMAGE_SIZE],
            device=self.active_device,
            parameters_count=self.total_parameters,
            is_warmed_up=self.is_warmed_up,
        )


model_manager = ModelManager()
