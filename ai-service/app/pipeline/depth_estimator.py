import math

# Approximate real-world heights of target classes in meters
CLASS_HEIGHT_PRIORS_M = {
    "person": 1.70,
    "traffic_cone": 0.70,
    "barrier": 0.85,
    "vehicle": 1.50,
    "chair": 0.80,
    "dog": 0.50,
    "cat": 0.30,
}

def estimate_monocular_depth(
    class_name: str,
    bbox_height_px: float,
    focal_length_px: float = 500.0,
) -> float:
    """
    Calculate real-world geometric distance (meters) using pinhole camera trigonometry:
    distance = (focal_length * real_height) / bbox_height_in_pixels
    """
    if bbox_height_px <= 0:
        return 999.0

    real_height_m = CLASS_HEIGHT_PRIORS_M.get(class_name.lower(), 1.0)
    distance_m = (focal_length_px * real_height_m) / bbox_height_px
    return round(float(distance_m), 2)
