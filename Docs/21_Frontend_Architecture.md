# 21. Frontend Architecture

## 1. Executive Summary

This document specifies the software architecture, component hierarchy, streaming hooks, and user interface rendering pipelines of the **Web Command Dashboard** for the **ReckonBot V2X** platform.

Built with **React 19**, **Tailwind CSS 4**, and **Zustand**, the frontend delivers a high-performance, single-page application (SPA) enabling real-time telemetry observation, live video display with bounding box overlays, and low-latency vehicle teleoperation.

---

## 2. Component Hierarchy Tree

```text
App (Root Container)
├── Navbar / Header
│   ├── BotSelector (Select active vehicle node)
│   ├── ConnectionIndicator (Live / Stale / Offline)
│   └── ThemeToggle (Dark / Light mode)
│
├── Sidebar / Navigation
│   ├── NavItem: "Dashboard & Telemetry"
│   ├── NavItem: "Teleoperation & Video"
│   ├── NavItem: "Geofence Map"
│   └── NavItem: "Event Log & Diagnostics"
│
└── Main Content Container
    ├── StatusBanner (NORMAL / RESTRICTED ZONE / WAITING FOR FIX)
    │
    ├── TelemetryGrid (4-Card Metrics Display)
    │   ├── MotorGauges (Dual animated arc gauges for Left/Right PWM)
    │   ├── GPSGeofenceCard (Coordinates, Satellites, Zone Distance Meter)
    │   ├── ObstacleProximityCard (HC-SR04 cm readout & 4x IR indicators)
    │   └── EnvironmentalCard (DHT Temp, Humidity, System Uptime)
    │
    ├── VideoStreamPanel
    │   ├── VideoPlayer (Consumes /api/bot1/stream via canvas/img)
    │   └── BoundingBoxOverlay (AI object & human localization boxes)
    │
    ├── ControlPanel
    │   ├── TouchDPad (8-way virtual directional pad)
    │   ├── EmergencyStopButton (High-priority red action trigger)
    │   ├── HornToggle (Push-to-talk horn button)
    │   └── KeyboardHelperBar (WASD, Space, H cheat sheet)
    │
    └── EventLogTable (Rolling 50-event timestamped log table)
```

---

## 3. Core Frontend Hooks & Communication Layer

### 3.1 Server-Sent Events Hook (`useTelemetrySSE`)
```javascript
import { useEffect } from 'react';
import { useTelemetryStore } from '../store/telemetryStore';

export function useTelemetrySSE(botId = 'bot1') {
  const updateTelemetry = useTelemetryStore((state) => state.updateTelemetry);
  const setStale = useTelemetryStore((state) => state.setStale);

  useEffect(() => {
    const eventSource = new EventSource(`/api/${botId}/events`);

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        updateTelemetry(payload.telemetry);
        setStale(payload.stale);
      } catch (err) {
        console.error("Failed to parse SSE payload:", err);
      }
    };

    eventSource.onerror = () => {
      setStale(true);
    };

    return () => {
      eventSource.close();
    };
  }, [botId, updateTelemetry, setStale]);
}
```

---

### 3.2 Keyboard Control Hook (`useKeyboardControls`)
```javascript
import { useEffect } from 'react';
import { useBotCommands } from './useBotCommands';

export function useKeyboardControls() {
  const { sendCommand, triggerHorn, sendStop } = useBotCommands();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return;
      switch (e.key.toLowerCase()) {
        case 'w':
        case 'arrowup':    sendCommand('forward'); break;
        case 's':
        case 'arrowdown':  sendCommand('reverse'); break;
        case 'a':
        case 'arrowleft':  sendCommand('left'); break;
        case 'd':
        case 'arrowright': sendCommand('right'); break;
        case ' ':          sendStop(); break;
        case 'h':          triggerHorn('on'); break;
      }
    };

    const handleKeyUp = (e) => {
      switch (e.key.toLowerCase()) {
        case 'w': case 's': case 'a': case 'd':
        case 'arrowup': case 'arrowdown': case 'arrowleft': case 'arrowright':
          sendStop(); break;
        case 'h':
          triggerHorn('off'); break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [sendCommand, triggerHorn, sendStop]);
}
```

---

## 4. Viewport & Responsive Design Breakpoints

| Breakpoint Target | Minimum Width | Layout Configuration |
| :--- | :---: | :--- |
| **Mobile Portrait** | $< 768\text{ px}$ | Single-column stacked; sticky video player; large touch D-Pad |
| **Tablet / Laptop** | $768\text{ px} - 1280\text{ px}$ | 2-column layout: Telemetry grid left, Video & Controls right |
| **Desktop / Operations**| $> 1280\text{ px}$ | 3-column layout: Sidebar, Telemetry HUD, Dual Video & Controls |

---

## 5. Related Documentation

- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend gateway and proxying.
- [22_UI_UX_Guidelines.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/22_UI_UX_Guidelines.md) — UI styling and interaction rules.
- [23_State_Management.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/23_State_Management.md) — Zustand store schemas.
- [24_Styling.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/24_Styling.md) — Tailwind CSS tokens and themes.
