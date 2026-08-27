"""
API Integration Tests for ReckonBot AI Engine Endpoints.
"""

import pytest
import io
import cv2
import numpy as np
from fastapi.testclient import TestClient
from app.main import app
from app.model.manager import model_manager

# Ensure model is initialized for test suite
model_manager.initialize()
client = TestClient(app)


def test_healthz_endpoint():
    """Tests GET /healthz and validates schema output."""
    response = client.get("/healthz")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert data["service"] == "reckonbot-ai-engine"
    assert "model_loaded" in data


def test_model_metadata_endpoint():
    """Tests GET /api/v1/ai/model."""
    response = client.get("/api/v1/ai/model")
    assert response.status_code == 200
    data = response.json()
    assert data["classes_count"] == 6
    assert "damaged_box" in data["classes"]


def test_supported_classes_endpoint():
    """Tests GET /api/v1/ai/classes."""
    response = client.get("/api/v1/ai/classes")
    assert response.status_code == 200
    data = response.json()
    assert data["classes_count"] == 6


def test_simulate_frame_endpoint():
    """Tests POST /api/ai/simulate-frame simulation endpoint."""
    payload = {
        "label": "damaged_box",
        "bbox_height": 300.0,
        "confidence": 0.95,
    }
    response = client.post("/api/ai/simulate-frame", params=payload)
    assert response.status_code == 200
    data = response.json()
    assert "detections" in data
    assert len(data["detections"]) == 1
    assert data["detections"][0]["class_name"] == "damaged_box"


def test_infer_image_endpoint():
    """Tests POST /api/v1/ai/infer with an uploaded synthetic JPEG image."""
    img = np.zeros((480, 640, 3), dtype=np.uint8)
    _, encoded = cv2.imencode(".jpg", img)
    img_bytes = io.BytesIO(encoded.tobytes())

    response = client.post(
        "/api/v1/ai/infer",
        files={"file": ("test.jpg", img_bytes, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["schema_version"] == "1.0"
    assert "inference_latency_ms" in data
    assert "detections" in data
