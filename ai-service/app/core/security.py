"""
Security and Authentication Dependencies for ReckonBot AI Engine.
"""

from typing import Optional
from fastapi import Header, HTTPException, Security, status
from fastapi.security import APIKeyHeader
from .config import settings
from .logging import get_logger

logger = get_logger("security")

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(
    x_api_key: Optional[str] = Security(api_key_header),
    authorization: Optional[str] = Header(None),
) -> bool:
    """
    Validates incoming API Key or Bearer Token when auth is enabled.
    If ENABLE_AUTH is False, allows all requests cleanly.
    """
    if not settings.ENABLE_AUTH:
        return True

    # Check X-API-Key header
    if x_api_key and x_api_key == settings.AI_API_KEY:
        return True

    # Check Bearer Token header
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split("Bearer ", 1)[1].strip()
        if token == settings.AI_API_KEY:
            return True

    logger.warning("Unauthorized access attempt on protected AI endpoint")
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Unauthorized: Invalid or missing AI Engine API key",
        headers={"WWW-Authenticate": "ApiKey"},
    )
