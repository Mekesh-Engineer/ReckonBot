# 28. Deployment

## 1. Executive Summary

This document specifies the deployment architecture, 24/7 free cloud production deployment, local containerization configurations, microcontroller firmware flashing procedures, environment variables, CORS policies, and system startup sequencing for the **ReckonBot V2X** mobile robotics and AI vision platform.

---

## 2. Deployment Target Environments

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                Deployment Targets Matrix                               │
├─────────────────────┬──────────────────────┬──────────────────┬────────────────────────┤
│ Tier / Component    │ Tech Stack           │ Target Platform  │ Deployment Mechanism   │
├─────────────────────┼──────────────────────┼──────────────────┼────────────────────────┤
│ Frontend Dashboard  │ Next.js 15 (React)   │ Vercel (Edge)    │ Git CI/CD / Global CDN │
│ Backend Gateway     │ Node.js / Express TS │ Render / Koyeb   │ Git CI/CD Web Service  │
│ AI Inference Engine │ Python FastAPI, YOLO │ Hugging Face     │ Docker Container (CPU) │
│ Database / Auth     │ Firestore / Firebase │ Google Cloud     │ Managed Cloud Server   │
├─────────────────────┼──────────────────────┼──────────────────┼────────────────────────┤
│ Master Controller   │ C++ / FreeRTOS       │ ESP32 DevKit V1  │ esptool.py / Arduino 2 │
│ Vision Node         │ C++ / ESP-IDF        │ ESP32-CAM (AI)   │ FTDI Serial / IDE      │
└─────────────────────┴──────────────────────┴──────────────────┴────────────────────────┘
```

---

## 3. 24/7 Free Cloud Architecture Topology

The production cloud architecture allows the entire system to run online 24/7 without requiring local execution via VS Code or a local development computer.

```mermaid
flowchart LR
    User["📱 Mobile / PC Browser"]
    
    subgraph Cloud["24/7 Free Cloud Infrastructure"]
        FE["🎨 Frontend (Next.js)<br/>Hosted on: Vercel<br/>(https://reckonbot.vercel.app)"]
        BE["⚙️ Backend API (Node/Express)<br/>Hosted on: Render<br/>(https://reckonbot-backend.onrender.com)"]
        AI["🧠 AI Engine (FastAPI + YOLO)<br/>Hosted on: Hugging Face Spaces<br/>(https://reckonbot-ai.hf.space)"]
        DB[("🔥 Database & Auth<br/>Firebase / Supabase")]
    end

    subgraph EdgeHardware["Robotic Edge Hardware"]
        ESP_DRIVE["🚗 ESP32 Drive Controller"]
        ESP_CAM["📷 ESP32-CAM Vision Node"]
    end

    User -->|HTTPS Traffic| FE
    FE -->|REST API / WebSockets| BE
    BE -->|Inference Stream| AI
    BE -->|Read / Write State| DB
    ESP_DRIVE <-->|Telemetry / Control (MQTT/HTTP)| BE
    ESP_CAM -->|Video / MJPEG Stream| BE
```

---

## 4. Free Hosting Platform Comparison

| Component | Recommended Free Host | Free Tier Specifications | Why It Is Selected |
| :--- | :--- | :--- | :--- |
| **Frontend** | **[Vercel](https://vercel.com)** | Unlimited bandwidth (fair use 100GB/mo), global Edge CDN, auto SSL/TLS. | Native Next.js App Router support, instant Git branch previews, zero config. |
| **Backend Gateway** | **[Render](https://render.com)** | 750 free instance hours/month, 512 MB RAM, 0.1 vCPU. | Seamless Node.js runtime, custom domain support, Git push deployments. |
| **AI Inference Engine** | **[Hugging Face Spaces](https://huggingface.co/spaces)** | **16 GB RAM + 2 vCPU (Free Tier)**, Docker engine. | Standard free tiers (512MB) crash with Out-Of-Memory (OOM) on PyTorch/YOLO. HF Spaces provides 16GB free RAM. |
| **Database & Auth** | **[Firebase](https://firebase.google.com)** | 1 GB Firestore storage, 50k reads/day, 20k writes/day, free Auth. | Built-in real-time WebSocket sync and identity management. |

---

## 5. Step-by-Step Cloud Deployment Guide

### Phase 1: Push Project to GitHub

Ensure all source code across root, `backend`, and `ai-service` is committed to version control.

```bash
# Initialize and commit in project root
git init
git add .
git commit -m "feat: complete fullstack cloud deployment configuration"

# Link remote GitHub repository and push
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/ReckonBot.git
git branch -M main
git push -u origin main
```

---

### Phase 2: Deploy AI Engine on Hugging Face Spaces

1. Create a free account at [Hugging Face](https://huggingface.co).
2. Navigate to **New Space** (`https://huggingface.co/new-space`):
   - **Space Name**: `reckonbot-ai`
   - **License**: `mit` or `apache-2.0`
   - **Space SDK**: **Docker** (Blank)
   - **Hardware**: **CPU basic (2 vCPU, 16 GB RAM - Free)**
3. Create a `Dockerfile` inside `ai-service/`:

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for OpenCV and Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Install Python requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source and weights
COPY . .

# Hugging Face Spaces exposes port 7860
EXPOSE 7860

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
```

4. Push `ai-service` repository to Hugging Face or mirror your GitHub repository.
5. Hugging Face builds the container and provides a public endpoint:
   `https://<YOUR_USERNAME>-reckonbot-ai.hf.space`

---

### Phase 3: Deploy Backend Gateway on Render

1. Sign up at [Render.com](https://render.com) and link your GitHub account.
2. Click **New +** → **Web Service** → Select the `ReckonBot` repository.
3. Configure the build parameters:
   - **Name**: `reckonbot-backend`
   - **Region**: Select closest to your users (e.g., Frankfurt, Singapore, Ohio)
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start` (or `node dist/server.js`)
   - **Instance Type**: `Free`
4. Add **Environment Variables** under the *Environment* tab:
   - `PORT`: `10000`
   - `AI_SERVICE_URL`: `https://<YOUR_USERNAME>-reckonbot-ai.hf.space`
   - `CORS_ORIGIN`: `https://reckonbot.vercel.app`
   - `FIREBASE_PROJECT_ID`: `<YOUR_FIREBASE_PROJECT_ID>`
   - `FIREBASE_CLIENT_EMAIL`: `<YOUR_SERVICE_ACCOUNT_EMAIL>`
   - `FIREBASE_PRIVATE_KEY`: `<YOUR_SERVICE_ACCOUNT_PRIVATE_KEY>`
5. Click **Create Web Service**. Your public backend URL will be:
   `https://reckonbot-backend.onrender.com`

---

### Phase 4: Deploy Frontend Dashboard on Vercel

1. Log into [Vercel](https://vercel.com) using GitHub.
2. Click **Add New...** → **Project** → Import `ReckonBot`.
3. Configure the project:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `./` (Root)
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
4. Configure **Environment Variables**:
   - `NEXT_PUBLIC_API_URL`: `https://reckonbot-backend.onrender.com`
   - `NEXT_PUBLIC_FIREBASE_API_KEY`: `<YOUR_API_KEY>`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`: `<YOUR_AUTH_DOMAIN>`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`: `<YOUR_PROJECT_ID>`
5. Click **Deploy**. Vercel will build and assign your production URL:
   `https://reckonbot.vercel.app`

---

## 6. Service Interconnection, CORS & Security

### 6.1 Backend CORS Configuration (`backend/server.ts`)

```typescript
import express from 'express';
import cors from 'cors';

const app = express();

const allowedOrigins = [
  'https://reckonbot.vercel.app',
  'http://localhost:3000'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} blocked by CORS policy`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(express.json());
```

### 6.2 Frontend Dynamic API Client (`src/lib/api.ts`)

```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export async function sendRobotCommand(command: { action: string; speed?: number }) {
  const response = await fetch(`${API_BASE}/api/v1/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  
  if (!response.ok) {
    throw new Error(`Command failed with status: ${response.status}`);
  }
  return response.json();
}
```

### 6.3 Backend-to-AI Engine Client (`backend/src/services/aiService.ts`)

```typescript
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function requestDetection(imageBuffer: Buffer) {
  const response = await fetch(`${AI_SERVICE_URL}/detect`, {
    method: 'POST',
    body: imageBuffer,
    headers: { 'Content-Type': 'image/jpeg' },
  });
  return response.json();
}
```

---

## 7. Mobile Browser Access & PWA Optimization

1. **Direct Mobile Browser Access**: Access `https://reckonbot.vercel.app` from mobile Chrome, Safari, or Firefox.
2. **Automatic SSL/TLS**: Vercel and Render automatically provision Let's Encrypt certificates. HTTPS is required by mobile browsers for:
   - WebRTC video feeds
   - Camera access via `navigator.mediaDevices.getUserMedia()`
   - Geolocation APIs for geofence tracking
3. **PWA Home Screen Installation**:
   - On iOS (Safari): Tap **Share** → **Add to Home Screen**.
   - On Android (Chrome): Tap **Three Dots Menu** → **Install app** or **Add to Home screen**.

---

## 8. Free Domains and Custom Subdomains

* **Default Free Subdomains Provided**:
  - Frontend: `https://reckonbot.vercel.app`
  - Backend: `https://reckonbot-backend.onrender.com`
  - AI Engine: `https://<username>-reckonbot-ai.hf.space`
* **Custom Free Subdomains**:
  - Free developer subdomains can be claimed via [is-a.dev](https://is-a.dev) or [DuckDNS](https://www.duckdns.org).
  - Add the `CNAME` or `A` record generated by Vercel inside your domain DNS settings.

---

## 9. Free Tier Limitations & Engineering Mitigations

| Limitation | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Inactivity Spin-down (Render)** | Render free instances sleep after 15 minutes of inactivity; first request takes 30–50s to wake up. | Configure external HTTP heartbeat ping every 10 mins (see Section 10). |
| **Memory Ceiling (512 MB on Render)** | PyTorch/YOLO backend will crash with Out-Of-Memory (OOM). | Offload AI inference to **Hugging Face Spaces (16GB RAM free)**. |
| **CPU Only Inference** | Deep neural network inference may take 80–180ms per frame. | Deploy quantized Nano models (`yolov8n.pt` / `yolov11n.pt`) with input resolution set to $320 \times 320$ or $480 \times 480$. |
| **Bandwidth Limits** | 100 GB/month on Vercel. | Compress static assets, cache dashboard icons, stream MJPEG only during active sessions. |

---

## 10. 24/7 Continuous Operation & Sleep Prevention

To maintain continuous 24/7 responsiveness and eliminate cold start delays on Render:

1. Register a free account on **[UptimeRobot](https://uptimerobot.com)** or **[cron-job.org](https://cron-job.org)**.
2. Add a new **HTTP(s) Monitor**:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: `ReckonBot Backend Keepalive`
   - **URL**: `https://reckonbot-backend.onrender.com/health`
   - **Monitoring Interval**: `Every 10 minutes`
3. The keepalive monitor sends an automated lightweight HTTP request, keeping the container warm and ready for incoming commands at any time.

---

## 11. Local Docker Containerization (`docker-compose.yml`)

For local on-premises staging or edge host testing:

```yaml
version: '3.8'

services:
  backend-gateway:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "5000:5000"
    environment:
      - PORT=5000
      - AI_SERVICE_URL=http://ai-service:8000
      - CAMERA_HOST=http://192.168.1.51:81/stream
      - DRIVE_MCU_HOST=http://192.168.1.50:80
    restart: unless-stopped

  frontend-dashboard:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:5000
    depends_on:
      - backend-gateway
    restart: unless-stopped

  ai-service:
    build:
      context: ./ai-service
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - MODEL_PATH=/app/models/yolov8n.pt
    restart: unless-stopped
```

---

## 12. Microcontroller Firmware Flashing Instructions

### 12.1 Flashing ESP32 DevKit (Drive & Geofence Controller)
1. Open `firmware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino` in Arduino IDE 2.x.
2. Select Board: **ESP32 Dev Module**, Flash Frequency: **80MHz**, Upload Speed: **921600**.
3. Configure `config.h` with local 2.4 GHz Wi-Fi SSID, password, and backend gateway endpoint.
4. Connect via USB and click **Upload**.

### 12.2 Flashing ESP32-CAM (Vision Node)
1. Connect ESP32-CAM to an FTDI USB-to-UART programmer ($V_{CC} \rightarrow 5\text{V}$, $GND \rightarrow GND$, $TX \rightarrow RX$, $RX \rightarrow TX$).
2. **Bridge `GPIO0` to `GND`** to enter bootloader flashing mode.
3. Open `firmware/Vision_ESP32CAM/Vision_ESP32CAM.ino`, select Board: **AI Thinker ESP32-CAM**.
4. Upload sketch, remove the `GPIO0`-to-`GND` jumper, and press the onboard **RST** button.

---

## 13. System Verification Checklist

- [ ] Repository committed and synced to GitHub `main` branch.
- [ ] `ai-service` active on Hugging Face Spaces with `/health` returning `200 OK`.
- [ ] `backend` active on Render with `AI_SERVICE_URL` and `CORS_ORIGIN` env vars populated.
- [ ] `frontend` active on Vercel with `NEXT_PUBLIC_API_URL` pointing to Render.
- [ ] CORS policies verified without cross-origin console errors.
- [ ] UptimeRobot ping active on a 10-minute recurring schedule.
- [ ] Mobile browser verified with full telemetry, controls, and video streaming.

---

## 14. Related Documentation

- [04_Tech_Stack.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/04_Tech_Stack.md) — Technology Stack & Dependencies.
- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Hardware schematics and wiring.
- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — REST & WebSocket Gateway Architecture.
- [27_Model_Drift_and_AI_Monitoring.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/27_Model_Drift_and_AI_Monitoring.md) — AI Drift Detection & Monitoring.
- [29_Monitoring_and_Logging.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/29_Monitoring_and_Logging.md) — Cloud & Edge Logging Pipelines.
