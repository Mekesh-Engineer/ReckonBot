"""
Unit tests for SafetyEvaluator and AISafetyStateMachine in ReckonBot AI Engine.
"""

import pytest
from app.schemas.detection import DetectionObject, BoundingBox
from app.safety.evaluator import safety_evaluator
from app.safety.state_machine import safety_fsm, SafetyState


def test_safety_evaluator_nominal():
    """Verifies nominal state when objects are far away."""
    det = DetectionObject(
        id="det-1",
        class_id=4,
        class_name="box",
        confidence=0.92,
        bbox=BoundingBox(x1=100, y1=100, x2=200, y2=200),
        distance_m=2.5,
        severity="nominal",
    )
    hazard_state, should_estop, trigger = safety_evaluator.evaluate([det])
    assert hazard_state == "NOMINAL"
    assert should_estop is False


def test_safety_evaluator_warning():
    """Verifies warning state when obstacle is between 0.5m and 1.5m."""
    det = DetectionObject(
        id="det-2",
        class_id=2,
        class_name="table",
        confidence=0.89,
        bbox=BoundingBox(x1=100, y1=100, x2=300, y2=400),
        distance_m=1.1,
        severity="warning",
    )
    hazard_state, should_estop, trigger = safety_evaluator.evaluate([det])
    assert hazard_state == "WARNING"
    assert should_estop is False
    assert trigger is not None


def test_safety_evaluator_critical_estop():
    """Verifies emergency stop trigger when obstacle breaches 0.5m threshold."""
    det = DetectionObject(
        id="det-3",
        class_id=1,
        class_name="male",
        confidence=0.95,
        bbox=BoundingBox(x1=50, y1=50, x2=450, y2=450),
        distance_m=0.38,  # Critical breach (<0.50m)
        severity="critical",
    )
    hazard_state, should_estop, trigger = safety_evaluator.evaluate([det])
    assert hazard_state == "CRITICAL"
    assert should_estop is True
    assert trigger.class_name == "male"


def test_safety_evaluator_damaged_box_defect():
    """Verifies that damaged_box packaging anomalies trigger critical alerts."""
    det = DetectionObject(
        id="det-4",
        class_id=5,
        class_name="damaged_box",
        confidence=0.96,
        bbox=BoundingBox(x1=100, y1=100, x2=300, y2=300),
        distance_m=0.85,
        severity="critical",
    )
    hazard_state, should_estop, trigger = safety_evaluator.evaluate([det])
    assert hazard_state == "CRITICAL"
    assert should_estop is True
