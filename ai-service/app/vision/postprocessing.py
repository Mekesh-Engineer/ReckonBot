"""
Postprocessing Pipeline for ReckonBot Vision System.
Transforms raw model detections into validated DetectionObject instances
enriched with semantic metadata, tracking IDs, and safety severity tags.
"""

import time
from typing import List, Tuple, Optional
from ..core.config import settings
from ..model.inference import RawDetection
from ..model.registry import get_class_metadata
from ..vision.distance import distance_estimator
from ..schemas.detection import BoundingBox, DetectionObject


def postprocess_detections(
    tracked_detections: List[Tuple[RawDetection, Optional[int]]],
    frame_width: int = 640,
    frame_height: int = 480,
) -> List[DetectionObject]:
    """
    Constructs full DetectionObject representations with bounding boxes,
    distance calculations, and safety severity tags.
    """
    processed: List[DetectionObject] = []
    now_ms = int(time.time() * 1000)

    for idx, (raw, track_id) in enumerate(tracked_detections):
        # Clip bounding box coordinates to frame boundaries
        x1 = max(0.0, min(float(frame_width), raw.x1))
        y1 = max(0.0, min(float(frame_height), raw.y1))
        x2 = max(0.0, min(float(frame_width), raw.x2))
        y2 = max(0.0, min(float(frame_height), raw.y2))

        bbox_h = max(1.0, y2 - y1)
        meta = get_class_metadata(raw.class_name)

        # Estimate geometric distance
        distance_m = distance_estimator.estimate_distance(raw.class_name, bbox_h)

        # Determine severity level
        severity = "nominal"
        if raw.class_name == "damaged_box":
            severity = "critical"
        elif distance_m is not None:
            if distance_m <= settings.EMERGENCY_STOP_DISTANCE_M:
                severity = "critical"
            elif distance_m <= settings.WARNING_DISTANCE_M:
                severity = "warning"

        detection_obj = DetectionObject(
            id=f"det-{now_ms}-{idx}",
            class_id=raw.cls_id,
            class_name=raw.class_name,
            confidence=round(raw.conf, 3),
            bbox=BoundingBox(
                x1=round(x1, 1),
                y1=round(y1, 1),
                x2=round(x2, 1),
                y2=round(y2, 1),
            ),
            track_id=track_id,
            distance_m=distance_m,
            severity=severity,
            semantic_type=meta.semantic_type,
        )
        processed.append(detection_obj)

    return processed
