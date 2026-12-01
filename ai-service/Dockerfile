# =========================================================================================
# 🐳 ReckonBot AI Engine — Production CPU/Edge Dockerfile
# =========================================================================================

FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for OpenCV and healthchecks
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source and model weights
COPY app/ ./app/
COPY scripts/ ./scripts/

ENV PYTHONUNBUFFERED=1
ENV PORT=8000
ENV MODEL_PATH=/app/app/models/reckonbot_edge_deployment/ReckonBot-V2.pt
ENV MODEL_DEVICE=cpu

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/healthz || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
