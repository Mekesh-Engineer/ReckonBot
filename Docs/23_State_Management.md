# 23. State Management

## 1. Executive Summary

This document specifies the client-side state management architecture, Zustand store topologies, action dispatches, and optimistic UI update strategies for the **ReckonBot V2X Web Dashboard**.

---

## 2. Global State Architecture (Zustand)

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Zustand Global Store Tree                       │
├───────────────────┬───────────────────┬────────────────────────────────┤
│ Store Name        │ State Variables   │ Role / Responsibility          │
├───────────────────┼───────────────────┼────────────────────────────────┤
│ `telemetryStore`  │ lat, lon, fix, pwm│ Live sensor data & stale flags │
│ `controlStore`    │ activeCmd, speed  │ Teleoperation state & locks    │
│ `safetyStore`     │ inside, horn, stop│ Geofence status & E-Stop state │
│ `uiStore`         │ theme, activeTab  │ Theme toggle & active view     │
└───────────────────┴───────────────────┴────────────────────────────────┘
```

---

## 3. Primary Store Schemas & Implementation

### 3.1 Telemetry Store (`telemetryStore.js`)
```javascript
import { create } from 'zustand';

export const useTelemetryStore = create((set) => ({
  // GPS & Navigation
  latitude: 0.0,
  longitude: 0.0,
  hasFix: false,
  satellites: 0,
  
  // Geofencing
  insideZone: false,
  currentZoneName: "None",
  minDistanceToZone: 999.0,

  // Motor & Propulsion
  leftPwm: 0,
  rightPwm: 0,
  currentDirection: "STOP",

  // Proximity & Sensors
  ultrasonicDistanceCm: 400.0,
  temperatureC: 25.0,
  humidityPct: 50.0,
  uptimeMs: 0,

  // Connectivity
  isStale: true,
  lastUpdated: Date.now(),

  // Actions
  updateTelemetry: (data) => set((state) => ({
    latitude: data.lat ?? state.latitude,
    longitude: data.lon ?? state.longitude,
    hasFix: data.fix ?? state.hasFix,
    satellites: data.sats ?? state.satellites,
    insideZone: data.inside ?? state.insideZone,
    currentZoneName: data.zone ?? state.currentZoneName,
    minDistanceToZone: data.dist ?? state.minDistanceToZone,
    leftPwm: data.pwmL ?? state.leftPwm,
    rightPwm: data.pwmR ?? state.rightPwm,
    currentDirection: data.dir ?? state.currentDirection,
    ultrasonicDistanceCm: data.ultrasonic_cm ?? state.ultrasonicDistanceCm,
    temperatureC: data.temp_c ?? state.temperatureC,
    humidityPct: data.humidity_pct ?? state.humidityPct,
    uptimeMs: data.uptime ?? state.uptimeMs,
    isStale: false,
    lastUpdated: Date.now()
  })),

  setStale: (stale) => set({ isStale: stale })
}));
```

---

## 4. Staleness Detection & Offline State Transition

1. If no SSE telemetry packet is received for **$> 15\text{ seconds}$**, the `setStale(true)` action triggers.
2. The UI renders an amber `STALE TELEMETRY` warning over gauges.
3. If disconnection exceeds **$> 30\text{ seconds}$**, the vehicle state transitions to `OFFLINE`, disabling directional teleoperation buttons to prevent blind commanding.

---

## 5. Related Documentation

- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — React architecture.
- [22_UI_UX_Guidelines.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/22_UI_UX_Guidelines.md) — UI design rules.
- [25_User_Journey_Flows.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/25_User_Journey_Flows.md) — User interaction flows.
