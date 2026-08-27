"""
Unit tests for InferenceEngine and Vision Pre/Postprocessing.
"""

import pytest
import numpy as np
from app.model.manager import model_manager
from app.model.inference import inference_engine
from app.vision.distance import distance_estimator
from app.vision.tracking import object_tracker
from app.vision.postprocessing import postprocess_detections


@pytest.fixture(autouse=True)
def init_model():
    model_manager.initialize()


def test_inference_on_synthetic_frame():
    """Verifies that InferenceEngine executes and returns structured results."""
    frame = np.zeros((480, 640, 3), dtype=np.uint8)
    raw_dets, latency_ms = inference_engine.predict(frame)

    assert isinstance(raw_dets, list)
    assert latency_ms > 0.0


def test_distance_estimator_pinhole_depth():
    """Verifies geometric monocular depth estimation accuracy."""
    # Test a person (height prior 1.70m) occupying 250px on 500px focal length camera
    # Expected: (500 * 1.70) / 250 = 3.40m
    dist_m = distance_estimator.estimate_distance("male", bbox_height_px=250.0, focal_length_override=500.0)
    assert dist_m is not None
    # male is 1.75m -> (500 * 1.75) / 250 = 3.50m
    assert abs(dist_m - 3.50) < 0.1

    # Test a box (height prior 0.50m) occupying 500px
    # Expected: (500 * 0.50) / 500 = 0.50m
    dist_box = distance_estimator.estimate_distance("box", bbox_height_px=500.0, focal_length_override=500.0)
    assert dist_box is not None
    assert abs(dist_box - 0.50) < 0.05


def test_tracking_and_postprocessing():
    """Verifies persistent track IDs and DetectionObject schema construction."""
    from app.model.inference import RawDetection

    raw = [
        RawDetection(x1=100, y1=100, x2=200, y2=300, conf=0.88, cls_id=4, class_name="box"),
        RawDetection(x1=300, y1=150, x2=400, y2=350, conf=0.91, cls_id=5, class_name="damaged_box"),
    ]

    tracked = object_tracker.update(raw)
    assert len(tracked) == 2
    assert tracked[0][1] is not None  # Track ID assigned

    detections = postprocess_detections(tracked, frame_width=640, frame_height=480)
    assert len(detections) == 2
    assert detections[0].class_name == "box"
    assert detections[1].class_name == "damaged_box"
    assert detections[1].severity == "critical"
