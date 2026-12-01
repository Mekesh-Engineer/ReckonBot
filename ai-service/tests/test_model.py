"""
Unit tests for ModelManager and ClassRegistry in ReckonBot AI Engine.
"""

import pytest
import os
from app.core.config import settings
from app.model.manager import model_manager
from app.model.registry import CLASS_REGISTRY, get_class_metadata


def test_class_registry_completeness():
    """Verifies all 6 trained model classes are defined with complete metadata."""
    expected_classes = ["female", "male", "table", "door", "box", "damaged_box"]
    for cls_name in expected_classes:
        assert cls_name in CLASS_REGISTRY, f"Class {cls_name} missing from registry"
        meta = CLASS_REGISTRY[cls_name]
        assert meta.real_height_m > 0.0
        assert len(meta.color_bgr) == 3
        assert meta.color_hex.startswith("#")
        assert meta.default_severity in ("info", "warning", "critical")


def test_model_manager_initialization():
    """Verifies that ModelManager loads ReckonBot-V2.pt properly and extracts metadata."""
    success = model_manager.initialize()
    assert success is True
    assert model_manager.is_loaded is True
    assert model_manager.model_name == "ReckonBot-V2.pt"
    assert len(model_manager.classes) == 6
    assert "damaged_box" in model_manager.classes
    assert "box" in model_manager.classes
    assert model_manager.total_parameters > 10_000_000


def test_model_metadata_export():
    """Verifies that get_metadata produces valid Pydantic model representation."""
    meta = model_manager.get_metadata()
    assert meta.model_name == "ReckonBot-V2.pt"
    assert meta.classes_count == 6
    assert meta.architecture == "YOLOv8s"
    assert meta.framework == "ultralytics"
    assert meta.is_warmed_up is True
