"""
Main Application Entrypoint for ReckonBot AI Engine.
FastAPI microservice running YOLOv8 object detection, monocular depth estimation,
multi-sensor safety evaluation, and real-time MJPEG/telemetry streaming.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .core.logging import setup_logging, get_logger
from .pipeline.stream_worker import stream_worker
from .api.v1.health import router as health_router
from .api.v1.model import router as model_router
from .api.v1.inference import router as inference_router
from .api.v1.stream import router as stream_router
from .api.v1.telemetry import router as telemetry_router
from .api.v1.perception import router as perception_router

# Setup structured logging
setup_logging()
logger = get_logger("main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager handling startup initialization and clean shutdown."""
    logger.info(f"🌟 Starting {settings.SERVICE_NAME} v{settings.SERVICE_VERSION}...")
    # Start background stream worker (loads model, warms up, starts camera stream)
    await stream_worker.start()
    yield
    logger.info("🛑 Shutting down AI Engine microservice...")
    await stream_worker.stop()


app = FastAPI(
    title="ReckonBot AI Perception Engine",
    description="Production-grade AI vision microservice with YOLOv8s object detection, geometric depth, and safety guard.",
    version=settings.SERVICE_VERSION,
    lifespan=lifespan,
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Subsystem Routers
app.include_router(health_router)
app.include_router(model_router)
app.include_router(inference_router)
app.include_router(stream_router)
app.include_router(telemetry_router)
app.include_router(perception_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=False,
    )
