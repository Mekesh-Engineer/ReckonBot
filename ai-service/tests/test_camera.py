"""
Unit tests for CameraStreamManager in ReckonBot AI Engine.
"""

import pytest
import numpy as np
from app.vision.camera import camera_stream


def test_synthetic_frame_generation():
    """Verifies synthetic frame generation produces valid 640x480 RGB arrays."""
    frame = camera_stream._generate_synthetic_frame()
    assert isinstance(frame, np.ndarray)
    assert frame.shape == (480, 640, 3)
    assert frame.dtype == np.uint8


def test_manual_simulation_frame_injection():
    """Verifies test frames can be injected into the camera stream."""
    test_img = np.ones((480, 640, 3), dtype=np.uint8) * 128
    camera_stream.set_simulation_frame(test_img)

    latest = camera_stream.get_latest_frame()
    assert latest is not None
    assert np.array_equal(latest, test_img)
    assert camera_stream.latest_frame_id > 0
