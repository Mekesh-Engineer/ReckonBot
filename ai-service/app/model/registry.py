"""
Semantic Class Registry for ReckonBot AI Engine.
Reflects the exact 6 classes trained in ReckonBot-V2.pt:
  0: female
  1: male
  2: table
  3: door
  4: box
  5: damaged_box
"""

from typing import Dict, Any, Optional
from pydantic import BaseModel


class ClassMetadata(BaseModel):
    class_id: int
    class_name: str
    display_name: str
    semantic_type: str  # pedestrian, furniture, navigation, cargo, defect_anomaly
    real_height_m: float
    color_bgr: tuple[int, int, int]
    color_hex: str
    default_severity: str  # info, warning, critical
    safety_policy: str  # speed_restrict, avoidance, info, emergency_stop


# Exact Class Registry for ReckonBot-V2.pt
CLASS_REGISTRY: Dict[str, ClassMetadata] = {
    "female": ClassMetadata(
        class_id=0,
        class_name="female",
        display_name="Person (Female)",
        semantic_type="pedestrian",
        real_height_m=1.65,
        color_bgr=(248, 189, 56),   # Cyan in BGR
        color_hex="#38bdf8",
        default_severity="warning",
        safety_policy="speed_restrict_and_autobrake",
    ),
    "male": ClassMetadata(
        class_id=1,
        class_name="male",
        display_name="Person (Male)",
        semantic_type="pedestrian",
        real_height_m=1.75,
        color_bgr=(248, 189, 56),   # Cyan in BGR
        color_hex="#38bdf8",
        default_severity="warning",
        safety_policy="speed_restrict_and_autobrake",
    ),
    "table": ClassMetadata(
        class_id=2,
        class_name="table",
        display_name="Table / Workbench",
        semantic_type="furniture",
        real_height_m=0.75,
        color_bgr=(246, 92, 139),   # Purple in BGR
        color_hex="#8b5cf6",
        default_severity="warning",
        safety_policy="avoidance",
    ),
    "door": ClassMetadata(
        class_id=3,
        class_name="door",
        display_name="Door / Entryway",
        semantic_type="navigation",
        real_height_m=2.00,
        color_bgr=(129, 185, 16),   # Green in BGR
        color_hex="#10b981",
        default_severity="info",
        safety_policy="corridor_alignment",
    ),
    "box": ClassMetadata(
        class_id=4,
        class_name="box",
        display_name="Intact Package (Box)",
        semantic_type="cargo",
        real_height_m=0.50,
        color_bgr=(11, 158, 245),   # Amber in BGR
        color_hex="#f59e0b",
        default_severity="info",
        safety_policy="inventory_log_and_avoid",
    ),
    "damaged_box": ClassMetadata(
        class_id=5,
        class_name="damaged_box",
        display_name="Damaged Package (Defect)",
        semantic_type="defect_anomaly",
        real_height_m=0.50,
        color_bgr=(68, 68, 239),    # Red in BGR
        color_hex="#ef4444",
        default_severity="critical",
        safety_policy="defect_audit_and_emergency_stop",
    ),
}

# Fallback metadata for any unmapped class ID
DEFAULT_CLASS_METADATA = ClassMetadata(
    class_id=-1,
    class_name="unknown_obstacle",
    display_name="Unknown Obstacle",
    semantic_type="obstacle",
    real_height_m=1.00,
    color_bgr=(200, 200, 200),
    color_hex="#94a3b8",
    default_severity="warning",
    safety_policy="avoidance",
)


def get_class_metadata(class_identifier: Any) -> ClassMetadata:
    """Retrieves class metadata by class name or class ID."""
    if isinstance(class_identifier, int):
        for meta in CLASS_REGISTRY.values():
            if meta.class_id == class_identifier:
                return meta
    elif isinstance(class_identifier, str):
        key = class_identifier.lower()
        if key in CLASS_REGISTRY:
            return CLASS_REGISTRY[key]
        # Check partial/synonym mapping
        if "person" in key or "pedestrian" in key:
            return CLASS_REGISTRY["male"]
        if "defect" in key or "damage" in key:
            return CLASS_REGISTRY["damaged_box"]

    return DEFAULT_CLASS_METADATA
