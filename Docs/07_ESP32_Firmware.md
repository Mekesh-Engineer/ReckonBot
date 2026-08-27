# 07. ESP32 Firmware

## 1. Executive Summary

This document specifies the embedded C++ firmware architecture for the master **ESP32 DevKit** drive controller. It details the non-blocking cooperative execution loop, interrupt-safe peripheral handling, LEDC PWM motor generation, UART2 NMEA GPS parsing, Haversine geofence calculations, ultrasonic echo timing, buzzer state machine routines, and embedded HTTP server endpoints.

---

## 2. Firmware Architecture & Source Organization

The main sketch (`Hardware/Drive_Geofence_ESP32/Drive_Geofence_ESP32.ino`) operates as a single-thread cooperative scheduler using `millis()` timing routines with zero blocking `delay()` invocations.

```text
Drive_Geofence_ESP32/
├── Drive_Geofence_ESP32.ino        # Main cooperative loop and setup
├── config.h                        # Pin definitions, geofences, Wi-Fi credentials
├── motor_driver.h / .cpp           # LEDC PWM channel mapping and direction control
├── gps_geofence.h / .cpp           # TinyGPSPlus UART2 reading and Haversine math
├── buzzer_fsm.h / .cpp             # Non-blocking audio alert state machine
├── ultrasonic.h / .cpp             # 10 µs pulse generator and microsecond echo timer
└── web_reporter.h / .cpp           # Embedded REST API handlers & telemetry JSON builder
```

---

## 3. Cooperative Execution Loop Lifecycle

```text
void loop() {
  1. parseGPS();          // Ingest available NMEA bytes from HardwareSerial(2)
  2. tickSensors();        // Non-blocking trigger & measurement of HC-SR04 / DHT
  3. evaluateGeofence();   // Haversine distance computation & zone status update
  4. enforceSafety();      // Check ultrasonic distance (<20cm auto-brake) & speed caps
  5. tickBuzzer();         // Service audio alert state machine transitions
  6. updateLocalLCD();     // Refresh 16x2 LCD status display every 1000ms
  7. server.handleClient();// Process incoming REST API control requests
  8. dispatchTelemetry();  // POST telemetry JSON to backend gateway every 500ms
}
```

---

## 4. Subsystem Implementations

### 4.1 GPS Ingestion & Haversine Distance Engine

```cpp
#include <TinyGPSPlus.h>
#include <HardwareSerial.h>

TinyGPSPlus gps;
HardwareSerial gpsSerial(2); // UART2: RX = GPIO16

struct GeoZone {
  const char* name;
  double lat;
  double lon;
  double radiusMeters;
};

const GeoZone zones[] = {
  { "College Campus", 11.270545164086142, 77.60313552867667, 15.0 },
  { "Dispensary Quiet Zone", 11.269312544313157, 77.60397977509481, 15.0 }
};

void evaluateGeofence() {
  if (!gps.location.isValid()) {
    status.hasFix = false;
    return;
  }
  status.hasFix = true;
  status.lat = gps.location.lat();
  status.lon = gps.location.lng();
  
  bool previouslyInside = status.insideZone;
  status.insideZone = false;
  status.minDistance = 999999.0;

  for (const auto& zone : zones) {
    double d = TinyGPSPlus::distanceBetween(status.lat, status.lon, zone.lat, zone.lon);
    if (d < status.minDistance) {
      status.minDistance = d;
      status.currentZoneName = zone.name;
    }
    if (d <= zone.radiusMeters) {
      status.insideZone = true;
    }
  }

  // State Transition Audio Alerts
  if (status.insideZone && !previouslyInside) {
    triggerBuzzerPattern(BZ_ENTRY); // 2 short beeps
  } else if (!status.insideZone && previouslyInside) {
    triggerBuzzerPattern(BZ_EXIT);  // 1 long beep
  }
}
```

---

### 4.2 LEDC PWM Motor Modulation

The ESP32 LEDC peripheral generates hardware PWM on `GPIO32` (Channel 0) and `GPIO14` (Channel 1):

```cpp
const int PWM_FREQ = 1000;       // 1 kHz PWM Frequency
const int PWM_RES  = 8;          // 8-bit resolution (0–255 duty cycle)
const int CH_LEFT  = 0;
const int CH_RIGHT = 1;

void initMotors() {
  ledcSetup(CH_LEFT, PWM_FREQ, PWM_RES);
  ledcSetup(CH_RIGHT, PWM_FREQ, PWM_RES);
  ledcAttachPin(32, CH_LEFT);     // ENA
  ledcAttachPin(14, CH_RIGHT);    // ENB
  
  pinMode(27, OUTPUT); // IN1
  pinMode(26, OUTPUT); // IN2
  pinMode(25, OUTPUT); // IN3
  pinMode(33, OUTPUT); // IN4
}

int activePWM() {
  return status.insideZone ? SPEED_RESTRICTED : SPEED_FULL;
}

void setMotorSpeed(int leftPwm, int rightPwm) {
  ledcWrite(CH_LEFT, constrain(leftPwm, 0, 255));
  ledcWrite(CH_RIGHT, constrain(rightPwm, 0, 255));
}
```

---

### 4.3 Ultrasonic Timing & Auto-Braking

```cpp
#define TRIG_PIN 15
#define ECHO_PIN 34

float measureDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, 25000); // 25ms timeout
  if (duration == 0) return 400.0;
  return duration / 58.0; // Distance in cm
}

void enforceSafety() {
  float distanceCm = measureDistance();
  status.ultrasonicCm = distanceCm;

  if (distanceCm < 20.0 && status.currentDirection != DIR_STOP) {
    // Critical Proximity Hazard: Emergency Auto-Brake
    setMotorDirection(DIR_STOP);
    setMotorSpeed(0, 0);
    triggerBuzzerPattern(BZ_BLOCKED);
  }
}
```

---

### 4.4 Non-Blocking Buzzer State Machine

```cpp
enum BuzzerMode { BZ_IDLE, BZ_HONK, BZ_ENTRY, BZ_EXIT, BZ_BLOCKED };
BuzzerMode bzMode = BZ_IDLE;
unsigned long bzTimestamp = 0;
int bzStep = 0;

void tickBuzzer() {
  unsigned long now = millis();
  switch (bzMode) {
    case BZ_ENTRY: // 2 x 100ms beeps (ON 100ms -> OFF 100ms -> ON 100ms -> OFF)
      if (bzStep == 0) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 1 && now - bzTimestamp >= 100) { digitalWrite(5, LOW); bzTimestamp = now; bzStep++; }
      else if (bzStep == 2 && now - bzTimestamp >= 100) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 3 && now - bzTimestamp >= 100) { digitalWrite(5, LOW); bzMode = BZ_IDLE; bzStep = 0; }
      break;

    case BZ_EXIT: // 1 x 500ms beep
      if (bzStep == 0) { digitalWrite(5, HIGH); bzTimestamp = now; bzStep++; }
      else if (bzStep == 1 && now - bzTimestamp >= 500) { digitalWrite(5, LOW); bzMode = BZ_IDLE; bzStep = 0; }
      break;

    case BZ_BLOCKED: // 3 x 50ms rapid beeps
      if (bzStep % 2 == 0 && now - bzTimestamp >= 50) {
        digitalWrite(5, HIGH); bzTimestamp = now; bzStep++;
      } else if (bzStep % 2 == 1 && now - bzTimestamp >= 50) {
        digitalWrite(5, LOW); bzTimestamp = now; bzStep++;
        if (bzStep >= 6) { bzMode = BZ_IDLE; bzStep = 0; }
      }
      break;

    case BZ_HONK:
      digitalWrite(5, HIGH);
      break;

    case BZ_IDLE:
    default:
      digitalWrite(5, LOW);
      break;
  }
}
```

---

## 5. Related Documentation

- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Pinout mappings.
- [09_Sensors_and_Motor_Control.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/09_Sensors_and_Motor_Control.md) — Detailed sensor math and motor controls.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — Embedded REST API specifications.
- [26_Testing_and_Validation.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/26_Testing_and_Validation.md) — Firmware test protocols.
