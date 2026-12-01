"""
Tactical Computer Vision Frame Annotator for ReckonBot.
Renders bounding boxes, defect highlights, distance tags, and HUD diagnostics.
"""

import cv2
import numpy as np
from typing import List
from ..model.registry import get_class_metadata
from ..schemas.detection import DetectionObject


def draw_tactical_annotations(
    frame: np.ndarray,
    detections: List[DetectionObject],
    fps: float = 0.0,
    latency_ms: float = 0.0,
    model_name: str = "ReckonBot-V2.pt",
    hazard_state: str = "NOMINAL",
) -> np.ndarray:
    """
    Renders high-contrast bounding boxes, defect anomaly tags,
    and telemetry headers onto the OpenCV image frame.
    """
    annotated = frame.copy()
    h, w = annotated.shape[:2]

    # Draw HUD Header Bar
    cv2.rectangle(annotated, (0, 0), (w, 36), (15, 23, 42), -1)
    cv2.line(annotated, (0, 36), (w, 36), (51, 65, 85), 1)

    hud_text = f"MODEL: {model_name} | FPS: {fps:.1f} | LATENCY: {latency_ms:.1f}ms"
    cv2.putText(annotated, hud_text, (12, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (56, 189, 248), 1, cv2.LINE_AA)

    # Hazard indicator pill
    pill_color = (68, 68, 239) if hazard_state == "CRITICAL" else ((245, 158, 11) if hazard_state == "WARNING" else (16, 185, 129))
    cv2.rectangle(annotated, (w - 180, 6), (w - 12, 30), (30, 41, 59), -1)
    cv2.rectangle(annotated, (w - 180, 6), (w - 12, 30), pill_color, 1)
    cv2.putText(annotated, f"HAZARD: {hazard_state}", (w - 170, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.42, pill_color, 1, cv2.LINE_AA)

    # Draw Detections
    for det in detections:
        x1, y1 = int(det.bbox.x1), int(det.bbox.y1)
        x2, y2 = int(det.bbox.x2), int(det.bbox.y2)

        meta = get_class_metadata(det.class_name)
        color = meta.color_bgr

        # Critical override to high-visibility red
        if det.severity == "critical" or det.class_name == "damaged_box":
            color = (68, 68, 239)  # Red BGR

        # Draw main rectangle box
        cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

        # Draw Tactical Corner Accents
        corner_len = min(20, max(5, int((x2 - x1) * 0.2)))
        # Top-Left
        cv2.line(annotated, (x1, y1), (x1 + corner_len, y1), (255, 255, 255), 3)
        cv2.line(annotated, (x1, y1), (x1, y1 + corner_len), (255, 255, 255), 3)
        # Top-Right
        cv2.line(annotated, (x2, y1), (x2 - corner_len, y1), (255, 255, 255), 3)
        cv2.line(annotated, (x2, y1), (x2, y1 + corner_len), (255, 255, 255), 3)
        # Bottom-Left
        cv2.line(annotated, (x1, y2), (x1 + corner_len, y2), (255, 255, 255), 3)
        cv2.line(annotated, (x1, y2), (x1, y2 - corner_len), (255, 255, 255), 3)
        # Bottom-Right
        cv2.line(annotated, (x2, y2), (x2 - corner_len, y2), (255, 255, 255), 3)
        cv2.line(annotated, (x2, y2), (x2, y2 - corner_len), (255, 255, 255), 3)

        # Label Text
        track_str = f" #{det.track_id}" if det.track_id is not None else ""
        label_text = f"{det.class_name.upper()}{track_str} ({int(det.confidence * 100)}%)"

        # Distance tag
        if det.distance_m is not None:
            dist_text = f"DIST: {det.distance_m:.2f}m"
            if det.severity == "critical":
                dist_text += " [E-STOP]"
        else:
            dist_text = "DIST: N/A"

        # Draw Label Background Banner
        banner_h = 36 if det.distance_m is not None else 20
        banner_w = max(160, len(label_text) * 9)
        top_y = max(banner_h, y1)

        cv2.rectangle(annotated, (x1, top_y - banner_h), (x1 + banner_w, top_y), (15, 23, 42), -1)
        cv2.rectangle(annotated, (x1, top_y - banner_h), (x1 + banner_w, top_y), color, 1)

        cv2.putText(annotated, label_text, (x1 + 6, top_y - banner_h + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.42, color, 1, cv2.LINE_AA)
        if det.distance_m is not None:
            text_color = (255, 255, 255) if det.severity != "critical" else (68, 68, 239)
            cv2.putText(annotated, dist_text, (x1 + 6, top_y - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.38, text_color, 1, cv2.LINE_AA)

    # Draw Bottom Footer Branding
    cv2.putText(annotated, "RECKONBOT V2X PERCEPTION GUARD", (12, h - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (100, 116, 139), 1, cv2.LINE_AA)

    return annotated
