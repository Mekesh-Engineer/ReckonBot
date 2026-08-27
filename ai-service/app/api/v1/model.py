"""
Model Management API Endpoints for ReckonBot AI Engine.
"""

from typing import Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, Body
from ...core.security import verify_api_key
from ...model.manager import model_manager
from ...model.registry import CLASS_REGISTRY
from ...schemas.health import ModelMetadata

router = APIRouter(prefix="/api/v1/ai", tags=["Model Management"])


@router.get("/model", response_model=ModelMetadata)
async def get_active_model():
    """Returns metadata for the currently active vision model."""
    if not model_manager.is_loaded:
        raise HTTPException(status_code=503, detail="No model is currently loaded")
    return model_manager.get_metadata()


@router.get("/classes")
async def get_supported_classes() -> Dict[str, Any]:
    """Returns the exact class taxonomy and metadata registered in the model."""
    return {
        "classes_count": len(CLASS_REGISTRY),
        "classes": [c.model_dump() for c in CLASS_REGISTRY.values()],
    }


@router.post("/model/reload", dependencies=[Depends(verify_api_key)])
async def reload_model(model_path: str = Body(..., embed=True)):
    """Reloads or switches the model weights file dynamically."""
    success = model_manager.load_model(model_path)
    if not success:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to load model from path '{model_path}': {model_manager.load_error}",
        )
    return {
        "status": "success",
        "message": f"Successfully reloaded model from '{model_path}'",
        "metadata": model_manager.get_metadata(),
    }
