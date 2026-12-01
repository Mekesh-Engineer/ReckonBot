"""
YOLOv8 Perception & Monocular Depth Detector.

Loads weights from disk (yolov8n.pt / best.pt), runs forward inference on OpenCV frames,
and computes real-world geometric distances.
"""

import os
import time
import logging
from typing import List, Dict, Any
import numpy as np
from ..core.config import settings
from ..pipeline.depth_estimator import estimate_monocular_depth

logger = logging.getLogger("ai_detector")

class ObjectDetector:
    def __init__(self):
        self.model = None
        self.is_loaded = False
        self.load_model()

    def _resolve_model_path(self, path_str: str) -> str:
        base_name = os.path.basename(path_str)
        candidates = [
            path_str,
            os.path.join(os.getcwd(), path_str),
            os.path.join(os.path.dirname(__file__), "reckonbot_edge_deployment", base_name),
            os.path.join(os.path.dirname(__file__), "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.path.dirname(__file__), base_name),
            os.path.join(os.path.dirname(__file__), "ReckonBot-V2.pt"),
            os.path.join(os.path.dirname(__file__), "..", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.getcwd(), "ai-service", "app", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            os.path.join(os.getcwd(), "app", "models", "reckonbot_edge_deployment", "ReckonBot-V2.pt"),
            # Backward-compatibility fallbacks
            os.path.join(os.path.dirname(__file__), "ReckonBot.pt"),
            os.path.join(os.path.dirname(__file__), "..", "models", "ReckonBot.pt"),
            os.path.join(os.getcwd(), "ai-service", "app", "models", "ReckonBot.pt"),
            os.path.join(os.getcwd(), "app", "models", "ReckonBot.pt"),
        ]
        for c in candidates:
            if os.path.exists(c) and os.path.isfile(c):
                return os.path.abspath(c)
        return path_str

    def load_model(self):
        """Attempts to load the YOLOv8 model from disk."""
        model_path = self._resolve_model_path(settings.MODEL_PATH)
        try:
            from ultralytics import YOLO
            if os.path.exists(model_path):
                self.model = YOLO(model_path)
                self.is_loaded = True
                logger.info(f"✅ Loaded YOLO model from: {model_path}")
            else:
                logger.warning(f"⚠️ Model weights '{model_path}' not found on disk. Operating in fallback simulator mode.")
        except Exception as e:
            logger.warning(f"⚠️ Could not load Ultralytics YOLO: {e}. Operating in fallback simulator mode.")

    def detect(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        """
        Runs object detection on a BGR OpenCV image frame.
        Returns a list of structured detections with bounding boxes and distances.
        """
        if frame is None or frame.size == 0:
            return []

        h, w = frame.shape[:2]
        detections = []

        if self.is_loaded and self.model is not None:
            try:
                results = self.model(frame, conf=settings.CONFIDENCE_THRESHOLD, iou=settings.IOU_THRESHOLD, verbose=False)
                for r in results:
                    boxes = r.boxes
                    for box in boxes:
                        x1, y1, x2, y2 = box.xyxy[0].tolist()
                        conf = float(box.conf[0])
                        cls_id = int(box.cls[0])
                        label = r.names.get(cls_id, f"object_{cls_id}")

                        bbox_h = max(y2 - y1, 1.0)
                        distance_m = estimate_monocular_depth(
                            class_name=label,
                            bbox_height_px=bbox_h,
                            focal_length_px=settings.CAMERA_FOCAL_LENGTH_PX,
                        )

                        is_critical = distance_m <= settings.EMERGENCY_STOP_DISTANCE_M

                        detections.append({
                            "id": f"det-{int(time.time() * 1000)}-{len(detections)}",
                            "label": label,
                            "confidence": round(conf, 2),
                            "bbox": {
                                "x1": round(x1, 1),
                                "y1": round(y1, 1),
                                "x2": round(x2, 1),
                                "y2": round(y2, 1),
                            },
                            "estimatedDistanceM": distance_m,
                            "severity": "critical" if is_critical else "nominal",
                        })
                return detections
            except Exception as e:
                logger.error(f"Error during YOLO inference: {e}")
                return []

        return []

detector = ObjectDetector()
