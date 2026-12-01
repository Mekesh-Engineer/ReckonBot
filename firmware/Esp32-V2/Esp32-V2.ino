/**
 * =========================================================================================
 * 🛰️ ReckonBot V2 — Pure Wi-Fi High-Speed Teleoperation & Telemetry Engine
 * =========================================================================================
 * Hardware Target  : ESP32 DevKit V1 (WROOM-32 / WROOM-DA)
 * Core Architecture: Asymmetric Dual-Core FreeRTOS Partitioning
 *                    - Core 1: Dedicated Real-Time Motor Drive, Safety Watchdog & PWM Loop (>200 Hz)
 *                    - Core 0: Asynchronous HTTP Web Server, Sensor Acquisition, GPS & Telemetry
 * Communication    : 100% Pure Wi-Fi (REST API, Query Commands & Embedded Web Controller)
 * Web Interface    : Embedded Dark-Mode Responsive Cockpit at http://<ESP32_IP>/
 * Mode             : Pure Manual Teleoperation (Sensors are Telemetry-Only)
 * =========================================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <HardwareSerial.h>
#include <TinyGPSPlus.h>
#include <DHT.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <HTTPClient.h>
#include <esp_arduino_version.h>
#include <esp_system.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

// =========================================================================================
// 1. PIN CONFIGURATION & RESOLVED GPIO MAPPINGS
// =========================================================================================
/*
 * -----------------------------------------------------------------------------------------
 * PIN MAPPING:
 * 1. L298N Motor Driver:
 *    - PIN_MOTOR_ENA (GPIO 16) -> Left Motor Speed (LEDC Ch 0)
 *    - PIN_MOTOR_IN1 (GPIO 18) -> Left Motor Forward
 *    - PIN_MOTOR_IN2 (GPIO 19) -> Left Motor Reverse
 *    - PIN_MOTOR_IN3 (GPIO 21) -> Right Motor Forward
 *    - PIN_MOTOR_IN4 (GPIO 22) -> Right Motor Reverse
 *    - PIN_MOTOR_ENB (GPIO 17) -> Right Motor Speed (LEDC Ch 1)
 *
 * 2. Sensors & Peripherals (All Telemetry-Only, zero motor interference):
 *    - PIN_IR_LEFT   (GPIO 13) -> Proximity Telemetry (Active LOW with pullup)
 *    - PIN_IR_RIGHT  (GPIO 14) -> Proximity Telemetry (Active LOW with pullup)
 *    - PIN_US_TRIG   (GPIO 15) -> Ultrasonic Trigger (10 µs)
 *    - PIN_US_ECHO   (GPIO 34) -> Ultrasonic Echo (Input Only, via divider)
 *    - PIN_DHT_DATA  (GPIO 25) -> DHT11 Temp & Humidity Sensor
 *    - PIN_GPS_RX    (GPIO 26) -> HardwareSerial UART2 RX (from GPS TX)
 *    - PIN_GPS_TX    (GPIO 27) -> HardwareSerial UART2 TX (to GPS RX)
 *    - PIN_BUZZER    (GPIO 5)  -> Active Buzzer Driver
 *    - PIN_LIGHT     (GPIO 23) -> Headlight Relay Driver (Active HIGH)
 *    - PIN_BATTERY_ADC (GPIO 35) -> Battery Voltage ADC1 Ch 7
 * -----------------------------------------------------------------------------------------
 */

// L298N Dual H-Bridge Motor Driver
#define PIN_MOTOR_ENA       16  // Left motor speed PWM (LEDC Ch 0)
#define PIN_MOTOR_IN1       18  // Left motor forward
#define PIN_MOTOR_IN2       19  // Left motor reverse
#define PIN_MOTOR_IN3       21  // Right motor forward
#define PIN_MOTOR_IN4       22  // Right motor reverse
#define PIN_MOTOR_ENB       17  // Right motor speed PWM (LEDC Ch 1)

// Motor Direction Inversion Configuration
#define LEFT_MOTOR_REVERSED   false
#define RIGHT_MOTOR_REVERSED  false

// NEO-6M GPS Module (HardwareSerial UART2)
#define PIN_GPS_RX          26  // ESP32 RX2 <- GPS TX
#define PIN_GPS_TX          27  // ESP32 TX2 -> GPS RX

// HC-SR04 Ultrasonic Distance Sensor (Telemetry Only)
#define PIN_US_TRIG         15  // Trigger pulse output (10 µs)
#define PIN_US_ECHO         34  // Echo input (Input Only)

// Dual Front IR Proximity Sensors (Telemetry Only)
#define PIN_IR_LEFT         13  // Front-Left IR Sensor
#define PIN_IR_RIGHT        14  // Front-Right IR Sensor

// DHT11 Environmental Sensor
#define PIN_DHT_DATA        25  // Single-wire data line
#define DHT_TYPE            DHT11

// Active Buzzer Acoustic Alert System
#define PIN_BUZZER          5   // Active Buzzer Transistor Driver

// Headlights / Auxiliary Relay Driver
#define PIN_LIGHT           23  // Headlight Relay (Active HIGH)

// Battery Voltage Monitoring
#define PIN_BATTERY_ADC     35  // ADC1 Channel 7 (Input Only)

// =========================================================================================
// 2. CONSTANTS & SYSTEM CONFIGURATION
// =========================================================================================
const char* FIRMWARE_VERSION    = "v3.0.0-pure-wifi (2026)";
const char* WIFI_SSID           = "Mekesh";
const char* WIFI_PASS           = "12345678";
const uint16_t HTTP_PORT        = 80;
const char* DEVICE_AUTH_TOKEN   = ""; // Empty string allows unauthenticated control
const char* BOT_ID              = "bot1";
const char* GATEWAY_URL         = "http://192.168.1.100:3000/api/bot1/telemetry";

// Motor PWM Parameters (1 kHz optimal for L298N BJT H-Bridge)
#define PWM_FREQ_HZ         1000  // 1000 Hz PWM frequency
#define PWM_RESOLUTION_BITS 8     // 8-bit resolution (0 - 255)
#define LEDC_CH_LEFT        0
#define LEDC_CH_RIGHT       1

// Speed Limits
#define SPEED_MIN           0
#define SPEED_MAX           255
#define SPEED_DEFAULT       220   // Default driving speed PWM (0 - 255)

// Safety Watchdog: Stops motors automatically if no command received for this duration while driving
#define SAFETY_WATCHDOG_TIMEOUT_MS 2000

// =========================================================================================
// 3. DATA STRUCTURES & ENUMERATIONS
// =========================================================================================
enum DriveCommand {
  CMD_STOP,
  CMD_FORWARD,
  CMD_BACKWARD,
  CMD_LEFT,
  CMD_RIGHT,
  CMD_FORWARD_LEFT,
  CMD_FORWARD_RIGHT,
  CMD_BACKWARD_LEFT,
  CMD_BACKWARD_RIGHT,
  CMD_PIVOT_LEFT,
  CMD_PIVOT_RIGHT
};

enum BuzzerPattern {
  BZ_IDLE,
  BZ_HORN_BEEP,
  BZ_ENTRY,
  BZ_EXIT
};

enum WifiState {
  WIFI_STATE_DISCONNECTED,
  WIFI_STATE_CONNECTING,
  WIFI_STATE_CONNECTED,
  WIFI_STATE_FAILED
};

struct GeoZone {
  char id[24];
  char name[48];
  double lat;
  double lon;
  float radiusMeters;
  uint8_t speedLimitPWM;
  bool isQuietZone;
  bool isRestricted;
};

struct VehicleStatus {
  int currentPwm;
  int userPwmTarget;
  bool emergencyStopped;
  String stopReason;
  bool lightActive;

  // GPS Telemetry
  bool gpsFix;
  double latitude;
  double longitude;
  float altitudeM;
  float speedKmh;
  float hdop;
  int satellites;

  // Spatial Geofence Telemetry
  bool insideGeofence;
  bool hornBlocked;
  float distanceToNearestZone;
  String activeZoneName;

  // Sensor Telemetry
  long ultrasonicDistanceCm;
  bool isObstacleDetected;
  bool irFrontLeft;
  bool irFrontRight;

  // Environmental & Power Telemetry
  float temperatureC;
  float humidityPct;
  float batteryVoltageV;
  int batteryPercent;

  unsigned long lastCommandTimestampMs;
  int wifiRssiDbm;
  uint32_t freeHeapBytes;
  uint32_t totalCommandsExecuted;
};

struct RealTimeMetrics {
  unsigned long loopStartTimeUs;
  unsigned long maxLoopTimeUs;
  uint32_t loopCycles;
};

// =========================================================================================
// 4. GLOBAL OBJECTS & STATE VARIABLES
// =========================================================================================
WebServer server(HTTP_PORT);
Preferences geofencePrefs;
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);
DHT dht(PIN_DHT_DATA, DHT_TYPE);

// FreeRTOS Synchronization
SemaphoreHandle_t botStateMutex = NULL;
TaskHandle_t core0ServiceTaskHandle = NULL;

// Geofencing Definitions (Used for reporting & alerts only)
#define MAX_GEOFENCE_ZONES 10
GeoZone geofenceZones[MAX_GEOFENCE_ZONES];
int numGeofenceZones = 0;
uint32_t geofenceConfigVersion = 0;

// Motor State Variables
DriveCommand currentCommand = CMD_STOP;
volatile WifiState currentWifiState = WIFI_STATE_DISCONNECTED;
uint8_t defaultMotorSpeed = SPEED_DEFAULT;

// Buzzer State Machine
BuzzerPattern buzzerState = BZ_IDLE;
unsigned long buzzerTimerMs = 0;
int buzzerStep = 0;

// Speed of sound calculation (temperature compensated)
static float speedOfSoundCmPerUs = 0.034342f;

// Vehicle Telemetry State Structure
VehicleStatus botState = {
  .currentPwm = 0,
  .userPwmTarget = SPEED_DEFAULT,
  .emergencyStopped = false,
  .stopReason = "NONE",
  .lightActive = false,
  .gpsFix = false,
  .latitude = 11.274331,
  .longitude = 77.607765,
  .altitudeM = 0.0,
  .speedKmh = 0.0,
  .hdop = 99.9,
  .satellites = 0,
  .insideGeofence = false,
  .hornBlocked = false,
  .distanceToNearestZone = 9999.0,
  .activeZoneName = "OPEN_FIELD",
  .ultrasonicDistanceCm = 300,
  .isObstacleDetected = false,
  .irFrontLeft = false,
  .irFrontRight = false,
  .temperatureC = NAN,
  .humidityPct = NAN,
  .batteryVoltageV = 12.2f,
  .batteryPercent = 85,
  .lastCommandTimestampMs = 0,
  .wifiRssiDbm = -50,
  .freeHeapBytes = 250000,
  .totalCommandsExecuted = 0
};

RealTimeMetrics rtMetrics = {
  .loopStartTimeUs = 0,
  .maxLoopTimeUs = 0,
  .loopCycles = 0
};

// Forward Function Prototypes
void stopMotors();
void executeDrive(DriveCommand cmd, int customPwm = -1);
void setMotorSpeed(uint8_t speed);
void triggerBuzzerPattern(BuzzerPattern pattern);
void setHeadlight(bool state);
void soundHorn();
void evaluateGeofence();
void readSensorsTelemetry();
void readBattery();
void saveGeofenceToNVS();
void loadGeofenceFromNVS();
void loadDefaultGeofences();
void processCommandVerb(String verb, int pwmVal = -1);

// =========================================================================================
// 5. DIRECT MANUAL MOTOR CONTROL (Core 1)
// =========================================================================================
void setMotorOutputs(int in1, int in2, int in3, int in4, int pwmL, int pwmR) {
  // Apply motor direction inversions if configured
  if (LEFT_MOTOR_REVERSED)  { int t = in1; in1 = in2; in2 = t; }
  if (RIGHT_MOTOR_REVERSED) { int t = in3; in3 = in4; in4 = t; }

  digitalWrite(PIN_MOTOR_IN1, in1);
  digitalWrite(PIN_MOTOR_IN2, in2);
  digitalWrite(PIN_MOTOR_IN3, in3);
  digitalWrite(PIN_MOTOR_IN4, in4);

  pwmL = constrain(pwmL, 0, 255);
  pwmR = constrain(pwmR, 0, 255);

#if defined(ESP_ARDUINO_VERSION) && (ESP_ARDUINO_VERSION >= ESP_ARDUINO_VERSION_VAL(3, 0, 0))
  ledcWrite(PIN_MOTOR_ENA, pwmL);
  ledcWrite(PIN_MOTOR_ENB, pwmR);
#else
  ledcWrite(LEDC_CH_LEFT, pwmL);
  ledcWrite(LEDC_CH_RIGHT, pwmR);
#endif
}

void setMotorSpeed(uint8_t speed) {
  defaultMotorSpeed = speed;
  botState.userPwmTarget = speed;
  if (currentCommand != CMD_STOP) {
    executeDrive(currentCommand, speed);
  }
}

/**
 * @brief Executes motion commands directly based on user teleoperation input.
 *        No sensor override, no automatic braking, pure direct driver response.
 */
void executeDrive(DriveCommand cmd, int customPwm) {
  currentCommand = cmd;
  botState.lastCommandTimestampMs = millis();
  botState.totalCommandsExecuted++;

  if (customPwm > 0 && customPwm <= 255) {
    botState.userPwmTarget = customPwm;
  }

  int effectivePwm = botState.userPwmTarget;
  int turnInnerPwm = (int)(effectivePwm * 0.30f); // 30% PWM on inner wheels for differential turn

  switch (cmd) {
    case CMD_FORWARD:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(HIGH, LOW, HIGH, LOW, effectivePwm, effectivePwm);
      break;

    case CMD_BACKWARD:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(LOW, HIGH, LOW, HIGH, effectivePwm, effectivePwm);
      break;

    case CMD_LEFT:
    case CMD_PIVOT_LEFT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(LOW, HIGH, HIGH, LOW, effectivePwm, effectivePwm);
      break;

    case CMD_RIGHT:
    case CMD_PIVOT_RIGHT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(HIGH, LOW, LOW, HIGH, effectivePwm, effectivePwm);
      break;

    case CMD_FORWARD_LEFT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(HIGH, LOW, HIGH, LOW, turnInnerPwm, effectivePwm);
      break;

    case CMD_FORWARD_RIGHT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(HIGH, LOW, HIGH, LOW, effectivePwm, turnInnerPwm);
      break;

    case CMD_BACKWARD_LEFT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(LOW, HIGH, LOW, HIGH, turnInnerPwm, effectivePwm);
      break;

    case CMD_BACKWARD_RIGHT:
      botState.currentPwm = effectivePwm;
      setMotorOutputs(LOW, HIGH, LOW, HIGH, effectivePwm, turnInnerPwm);
      break;

    case CMD_STOP:
    default:
      botState.currentPwm = 0;
      setMotorOutputs(LOW, LOW, LOW, LOW, 0, 0);
      break;
  }
}

void forward()  { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_FORWARD); }
void backward() { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_BACKWARD); }
void left()     { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_LEFT); }
void right()    { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_RIGHT); }
void stopMotors() { executeDrive(CMD_STOP); }

/**
 * @brief Unified movement command parser supporting multiple verb notations.
 *        Compatible with both Next.js full words ("FORWARD") and single letters ("F", "U").
 */
void processCommandVerb(String verb, int pwmVal) {
  verb.trim();
  verb.toUpperCase();

  if (pwmVal > 0 && pwmVal <= 255) {
    setMotorSpeed((uint8_t)pwmVal);
  }

  if (verb == "FORWARD" || verb == "FWD" || verb == "F" || verb == "U") {
    Serial.printf("[WIFI-CMD] FORWARD (PWM: %d)\n", botState.userPwmTarget);
    forward();
  } else if (verb == "BACKWARD" || verb == "REV" || verb == "B" || verb == "D") {
    Serial.printf("[WIFI-CMD] BACKWARD (PWM: %d)\n", botState.userPwmTarget);
    backward();
  } else if (verb == "LEFT" || verb == "L") {
    Serial.printf("[WIFI-CMD] TURN LEFT (PWM: %d)\n", botState.userPwmTarget);
    left();
  } else if (verb == "RIGHT" || verb == "R") {
    Serial.printf("[WIFI-CMD] TURN RIGHT (PWM: %d)\n", botState.userPwmTarget);
    right();
  } else if (verb == "FORWARD_LEFT" || verb == "FL" || verb == "T") {
    Serial.println("[WIFI-CMD] FORWARD-LEFT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_FORWARD_LEFT);
  } else if (verb == "FORWARD_RIGHT" || verb == "FR" || verb == "F_R") {
    Serial.println("[WIFI-CMD] FORWARD-RIGHT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_FORWARD_RIGHT);
  } else if (verb == "BACKWARD_LEFT" || verb == "BL" || verb == "H") {
    Serial.println("[WIFI-CMD] BACKWARD-LEFT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_BACKWARD_LEFT);
  } else if (verb == "BACKWARD_RIGHT" || verb == "BR" || verb == "G") {
    Serial.println("[WIFI-CMD] BACKWARD-RIGHT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_BACKWARD_RIGHT);
  } else if (verb == "PIVOT_LEFT" || verb == "PL" || verb == "Q") {
    Serial.println("[WIFI-CMD] PIVOT-LEFT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_PIVOT_LEFT);
  } else if (verb == "PIVOT_RIGHT" || verb == "PR" || verb == "E") {
    Serial.println("[WIFI-CMD] PIVOT-RIGHT");
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
    executeDrive(CMD_PIVOT_RIGHT);
  } else if (verb == "STOP" || verb == "S" || verb == "BRAKE") {
    Serial.println("[WIFI-CMD] STOP MOTORS");
    stopMotors();
  } else if (verb == "HORN" || verb == "HORN_TRIGGER" || verb == "V") {
    Serial.println("[WIFI-CMD] HORN SOUND");
    soundHorn();
  } else if (verb == "LIGHT_ON" || verb == "LIGHT_1") {
    setHeadlight(true);
  } else if (verb == "LIGHT_OFF" || verb == "LIGHT_0") {
    setHeadlight(false);
  } else if (verb == "LIGHT_TOGGLE") {
    setHeadlight(!botState.lightActive);
  } else {
    Serial.printf("[WIFI-CMD] Unknown verb: '%s'\n", verb.c_str());
  }
}

// =========================================================================================
// 6. SENSORS & ACOUSTIC ENGINE (Reporting Only)
// =========================================================================================
void triggerBuzzerPattern(BuzzerPattern pattern) {
  buzzerState = pattern;
  buzzerStep = 0;
  buzzerTimerMs = millis();
}

void soundHorn() {
  triggerBuzzerPattern(BZ_HORN_BEEP);
}

void setHeadlight(bool state) {
  botState.lightActive = state;
  digitalWrite(PIN_LIGHT, botState.lightActive ? HIGH : LOW);
  Serial.printf("[LIGHT] Headlights %s\n", botState.lightActive ? "ON" : "OFF");
}

void updateBuzzer() {
  unsigned long now = millis();
  switch (buzzerState) {
    case BZ_HORN_BEEP: // Standard double-beep for manual horn
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 80) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 3; buzzerTimerMs = now; }
      else if (buzzerStep == 3 && now - buzzerTimerMs >= 120) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_ENTRY: // Geofence zone entry acoustic notification
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 3; buzzerTimerMs = now; }
      else if (buzzerStep == 3 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_EXIT: // Geofence zone exit acoustic notification
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 350) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_IDLE:
    default:
      break;
  }
}

// Haversine Distance Calculation in Meters (Telemetry Only)
double haversineDistanceMeters(double lat1, double lon1, double lat2, double lon2) {
  const double R = 6371000.0; // Earth radius in meters
  double phi1 = radians(lat1);
  double phi2 = radians(lat2);
  double deltaPhi = radians(lat2 - lat1);
  double deltaLambda = radians(lon2 - lon1);

  double a = sin(deltaPhi / 2.0) * sin(deltaPhi / 2.0) +
             cos(phi1) * cos(phi2) *
             sin(deltaLambda / 2.0) * sin(deltaLambda / 2.0);
  double c = 2.0 * atan2(sqrt(a), sqrt(1.0 - a));
  return R * c;
}

void evaluateGeofence() {
  if (!botState.gpsFix || numGeofenceZones == 0) {
    botState.insideGeofence = false;
    botState.hornBlocked = false;
    botState.distanceToNearestZone = 9999.0f;
    botState.activeZoneName = "NO_GPS_FIX";
    return;
  }

  bool insideAny = false;
  bool quiet = false;
  double minDistance = 999999.0;
  const char* zoneName = "OPEN_FIELD";

  for (int i = 0; i < numGeofenceZones; i++) {
    double dist = haversineDistanceMeters(botState.latitude, botState.longitude, geofenceZones[i].lat, geofenceZones[i].lon);
    if (dist < minDistance) {
      minDistance = dist;
      zoneName = geofenceZones[i].name;
    }

    if (dist <= (geofenceZones[i].radiusMeters + 1.5)) {
      insideAny = true;
      if (geofenceZones[i].isQuietZone) {
        quiet = true;
      }
    }
  }

  // Trigger acoustic transition alerts on zone change (Reporting only)
  if (insideAny != botState.insideGeofence) {
    if (insideAny) triggerBuzzerPattern(BZ_ENTRY);
    else triggerBuzzerPattern(BZ_EXIT);
  }

  botState.insideGeofence = insideAny;
  botState.hornBlocked = quiet;
  botState.distanceToNearestZone = (float)minDistance;
  botState.activeZoneName = zoneName;
}

// Sensor Polling: Ultrasonic & Dual Front IR Proximity (Telemetry Only)
void readSensorsTelemetry() {
  // 1. Dual IR Proximity Sensors (Active LOW)
  botState.irFrontLeft = (digitalRead(PIN_IR_LEFT) == LOW);
  botState.irFrontRight = (digitalRead(PIN_IR_RIGHT) == LOW);

  // 2. HC-SR04 Ultrasonic Distance Reading
  digitalWrite(PIN_US_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_US_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_US_TRIG, LOW);

  unsigned long duration = pulseIn(PIN_US_ECHO, HIGH, 12000);
  if (duration == 0) {
    botState.ultrasonicDistanceCm = 300;
  } else {
    botState.ultrasonicDistanceCm = (long)(duration * 0.5f * speedOfSoundCmPerUs);
  }

  botState.isObstacleDetected = (botState.ultrasonicDistanceCm < 20) || botState.irFrontLeft || botState.irFrontRight;
}

// Battery Voltage Reading with Smoothing (Telemetry Only)
void readBattery() {
  int rawAdc = analogRead(PIN_BATTERY_ADC);
  // ADC full scale 3.3V, 12-bit (4095), 4:1 voltage divider (R1=30k, R2=10k)
  float pinVoltage = (rawAdc / 4095.0f) * 3.3f;
  float measuredPackVoltage = pinVoltage * 4.0f; // Multiplier for 3S Pack (~11.1V - 12.6V)

  // Exponential moving average filter
  botState.batteryVoltageV = (botState.batteryVoltageV * 0.85f) + (measuredPackVoltage * 0.15f);

  // Estimate State of Charge (SoC %) for 3S Li-ion battery (9.6V empty to 12.6V full)
  float pct = ((botState.batteryVoltageV - 9.6f) / (12.6f - 9.6f)) * 100.0f;
  botState.batteryPercent = constrain((int)pct, 0, 100);
}

// Flash NVS Geofence Storage
void saveGeofenceToNVS() {
  geofencePrefs.begin("geofence_cfg", false);
  geofencePrefs.putUInt("version", geofenceConfigVersion);
  geofencePrefs.putInt("count", numGeofenceZones);
  geofencePrefs.putBytes("zones", geofenceZones, sizeof(GeoZone) * numGeofenceZones);
  geofencePrefs.end();
  Serial.printf("[NVS] Saved %d Geofence Zones (Version %u)\n", numGeofenceZones, geofenceConfigVersion);
}

void loadGeofenceFromNVS() {
  geofencePrefs.begin("geofence_cfg", true);
  geofenceConfigVersion = geofencePrefs.getUInt("version", 0);
  int count = geofencePrefs.getInt("count", 0);

  if (count > 0 && count <= MAX_GEOFENCE_ZONES) {
    numGeofenceZones = count;
    geofencePrefs.getBytes("zones", geofenceZones, sizeof(GeoZone) * numGeofenceZones);
    Serial.printf("[✓] Loaded %d Geofence Zones from NVS (Config Version %u)\n", numGeofenceZones, geofenceConfigVersion);
  } else {
    loadDefaultGeofences();
  }
  geofencePrefs.end();
}

void loadDefaultGeofences() {
  numGeofenceZones = 4;
  geofenceConfigVersion = 1;

  strncpy(geofenceZones[0].id, "zone-1", sizeof(geofenceZones[0].id) - 1);
  strncpy(geofenceZones[0].name, "KEC EEE & EIE Department", sizeof(geofenceZones[0].name) - 1);
  geofenceZones[0].lat = 11.27433137163663;
  geofenceZones[0].lon = 77.60776507670889;
  geofenceZones[0].radiusMeters = 70.0f;
  geofenceZones[0].speedLimitPWM = 100;
  geofenceZones[0].isQuietZone = true;
  geofenceZones[0].isRestricted = true;

  strncpy(geofenceZones[1].id, "zone-2", sizeof(geofenceZones[1].id) - 1);
  strncpy(geofenceZones[1].name, "KEC IT Park & Kongu TBI Centre", sizeof(geofenceZones[1].name) - 1);
  geofenceZones[1].lat = 11.27358246213858;
  geofenceZones[1].lon = 77.60712068618346;
  geofenceZones[1].radiusMeters = 60.0f;
  geofenceZones[1].speedLimitPWM = 120;
  geofenceZones[1].isQuietZone = false;
  geofenceZones[1].isRestricted = true;

  strncpy(geofenceZones[2].id, "zone-3", sizeof(geofenceZones[2].id) - 1);
  strncpy(geofenceZones[2].name, "Kongu Bus Stand", sizeof(geofenceZones[2].name) - 1);
  geofenceZones[2].lat = 11.273336035444302;
  geofenceZones[2].lon = 77.60783613039241;
  geofenceZones[2].radiusMeters = 50.0f;
  geofenceZones[2].speedLimitPWM = 80;
  geofenceZones[2].isQuietZone = false;
  geofenceZones[2].isRestricted = true;

  strncpy(geofenceZones[3].id, "zone-4", sizeof(geofenceZones[3].id) - 1);
  strncpy(geofenceZones[3].name, "KVITT Trust Building", sizeof(geofenceZones[3].name) - 1);
  geofenceZones[3].lat = 11.273800223997624;
  geofenceZones[3].lon = 77.60768977182664;
  geofenceZones[3].radiusMeters = 45.0f;
  geofenceZones[3].speedLimitPWM = 0;
  geofenceZones[3].isQuietZone = true;
  geofenceZones[3].isRestricted = true;

  Serial.println("[✓] Initialized Default Factory Geofences");
}

// =========================================================================================
// 7. EMBEDDED WEB CONTROL PAGE (Hosted directly on ESP32 at http://<ESP32_IP>/)
// =========================================================================================
const char INDEX_HTML[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>ReckonBot V2X Wi-Fi Cockpit</title>
  <style>
    :root {
      --bg: #0b0f19;
      --card: #131b2e;
      --card-border: #1f2d4d;
      --accent: #38bdf8;
      --accent-glow: rgba(56, 189, 248, 0.35);
      --danger: #ef4444;
      --danger-glow: rgba(239, 68, 68, 0.45);
      --success: #10b981;
      --warning: #f59e0b;
      --text: #f8fafc;
      --text-muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; align-items: center; padding: 12px; }
    .container { width: 100%; max-width: 520px; display: flex; flex-direction: column; gap: 14px; }
    
    /* Header Card */
    .header { background: var(--card); border: 1px solid var(--card-border); border-radius: 18px; padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
    .title-group { display: flex; align-items: center; gap: 10px; }
    .logo-badge { width: 38px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, #0284c7, #38bdf8); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; }
    .title-text h1 { font-size: 16px; font-weight: 800; letter-spacing: 0.5px; }
    .title-text p { font-size: 11px; color: var(--text-muted); }
    .status-badge { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; background: rgba(16, 185, 129, 0.15); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.3); display: flex; align-items: center; gap: 6px; }
    .status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--success); animation: pulse 1.5s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }

    /* D-Pad Controller */
    .pad-card { background: var(--card); border: 1px solid var(--card-border); border-radius: 24px; padding: 20px 14px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; width: 100%; max-width: 320px; aspect-ratio: 1/1; }
    .ctrl-btn { background: #1a243b; border: 1px solid #2a3b61; border-radius: 16px; color: var(--text); font-size: 22px; font-weight: bold; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; transition: all 0.1s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.25); -webkit-tap-highlight-color: transparent; }
    .ctrl-btn:active, .ctrl-btn.active { transform: scale(0.93); background: var(--accent); color: #000; border-color: var(--accent); box-shadow: 0 0 20px var(--accent-glow); }
    .ctrl-btn.btn-stop { background: rgba(239, 68, 68, 0.2); border-color: var(--danger); color: var(--danger); font-size: 16px; font-weight: 900; letter-spacing: 1px; }
    .ctrl-btn.btn-stop:active, .ctrl-btn.btn-stop.active { background: var(--danger); color: #fff; box-shadow: 0 0 25px var(--danger-glow); }
    .ctrl-btn span { font-size: 10px; margin-top: 2px; font-weight: 600; opacity: 0.8; }

    /* Slider Card */
    .slider-card { background: var(--card); border: 1px solid var(--card-border); border-radius: 18px; padding: 14px 18px; display: flex; flex-direction: column; gap: 10px; }
    .slider-header { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700; }
    .slider-header span.val { color: var(--accent); font-family: monospace; font-size: 14px; }
    input[type=range] { width: 100%; height: 8px; border-radius: 5px; background: #223152; outline: none; -webkit-appearance: none; }
    input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: var(--accent); cursor: pointer; box-shadow: 0 0 10px var(--accent-glow); }
    .presets { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .preset-btn { background: #1a243b; border: 1px solid #2a3b61; border-radius: 10px; padding: 6px 0; font-size: 11px; font-weight: 700; color: var(--text-muted); cursor: pointer; }
    .preset-btn:active { background: var(--accent); color: #000; }

    /* Aux Controls */
    .aux-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .aux-btn { background: var(--card); border: 1px solid var(--card-border); border-radius: 16px; padding: 14px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; font-weight: 700; color: var(--text); cursor: pointer; transition: all 0.15s; }
    .aux-btn.light-on { background: rgba(245, 158, 11, 0.2); border-color: var(--warning); color: var(--warning); box-shadow: 0 0 15px rgba(245, 158, 11, 0.3); }
    .aux-btn:active { transform: scale(0.96); }

    /* Telemetry Grid */
    .telemetry-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .tele-card { background: var(--card); border: 1px solid var(--card-border); border-radius: 14px; padding: 10px 14px; display: flex; flex-direction: column; gap: 3px; }
    .tele-card .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); font-weight: 700; }
    .tele-card .val { font-size: 15px; font-weight: 800; color: var(--text); font-family: monospace; }
    .tele-card .val.highlight { color: var(--accent); }
    .tele-card .val.warn { color: var(--warning); }
    .tele-card .val.danger { color: var(--danger); }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div class="title-group">
        <div class="logo-badge">🤖</div>
        <div class="title-text">
          <h1>ReckonBot V2X</h1>
          <p>Wi-Fi Direct Teleoperation</p>
        </div>
      </div>
      <div class="status-badge">
        <span class="status-dot"></span>
        <span id="connState">WI-FI ONLINE</span>
      </div>
    </div>

    <!-- D-Pad Navigation -->
    <div class="pad-card">
      <div class="dpad-grid">
        <button class="ctrl-btn" data-cmd="FL">↖<span>FL</span></button>
        <button class="ctrl-btn" data-cmd="F">▲<span>FWD</span></button>
        <button class="ctrl-btn" data-cmd="FR">↗<span>FR</span></button>
        
        <button class="ctrl-btn" data-cmd="L">◀<span>LEFT</span></button>
        <button class="ctrl-btn btn-stop" data-cmd="S">STOP</button>
        <button class="ctrl-btn" data-cmd="R">▶<span>RIGHT</span></button>
        
        <button class="ctrl-btn" data-cmd="BL">↙<span>BL</span></button>
        <button class="ctrl-btn" data-cmd="B">▼<span>REV</span></button>
        <button class="ctrl-btn" data-cmd="BR">↘<span>BR</span></button>
      </div>
    </div>

    <!-- Speed Slider -->
    <div class="slider-card">
      <div class="slider-header">
        <span>PROPULSION PWM</span>
        <span class="val" id="pwmDisplay">220 PWM (86%)</span>
      </div>
      <input type="range" id="pwmSlider" min="0" max="255" value="220" oninput="updateSpeed(this.value)">
      <div class="presets">
        <button class="preset-btn" onclick="setPreset(80)">30%</button>
        <button class="preset-btn" onclick="setPreset(130)">50%</button>
        <button class="preset-btn" onclick="setPreset(200)">75%</button>
        <button class="preset-btn" onclick="setPreset(255)">100%</button>
      </div>
    </div>

    <!-- Aux Buttons -->
    <div class="aux-grid">
      <button class="aux-btn" id="lightBtn" onclick="toggleLight()">💡 HEADLIGHTS</button>
      <button class="aux-btn" id="hornBtn" onclick="soundHorn()">📢 SOUND HORN</button>
    </div>

    <!-- Telemetry Cards -->
    <div class="telemetry-grid">
      <div class="tele-card">
        <div class="lbl">Battery Voltage</div>
        <div class="val highlight" id="teleBatt">-- V (--%)</div>
      </div>
      <div class="tele-card">
        <div class="lbl">Sonar Distance</div>
        <div class="val" id="teleSonar">-- cm</div>
      </div>
      <div class="tele-card">
        <div class="lbl">GPS Position</div>
        <div class="val" id="teleGps">--° N, --° E</div>
      </div>
      <div class="tele-card">
        <div class="lbl">Geofence Zone</div>
        <div class="val highlight" id="teleZone">OPEN FIELD</div>
      </div>
      <div class="tele-card">
        <div class="lbl">Environment</div>
        <div class="val" id="teleDht">--°C | --%</div>
      </div>
      <div class="tele-card">
        <div class="lbl">Free Heap / Ping</div>
        <div class="val" id="teleSys">-- KB | -- ms</div>
      </div>
    </div>
  </div>

  <script>
    let activeSpeed = 220;
    let isLightOn = false;
    let activeCmd = 'S';

    // Direct HTTP Command Dispatch
    async function sendCmd(verb, pwm = activeSpeed) {
      activeCmd = verb;
      try {
        await fetch(`/control?cmd=${verb}&pwm=${pwm}`, { method: 'GET', cache: 'no-store' });
      } catch (e) {
        console.error("Command error:", e);
      }
    }

    function updateSpeed(val) {
      activeSpeed = parseInt(val);
      const pct = Math.round((activeSpeed / 255) * 100);
      document.getElementById('pwmDisplay').innerText = `${activeSpeed} PWM (${pct}%)`;
      fetch(`/speed?val=${activeSpeed}`);
    }

    function setPreset(val) {
      document.getElementById('pwmSlider').value = val;
      updateSpeed(val);
    }

    async function toggleLight() {
      isLightOn = !isLightOn;
      const btn = document.getElementById('lightBtn');
      if (isLightOn) {
        btn.classList.add('light-on');
        btn.innerText = '💡 LIGHTS ON';
      } else {
        btn.classList.remove('light-on');
        btn.innerText = '💡 HEADLIGHTS';
      }
      await fetch(`/light?state=${isLightOn ? 1 : 0}`);
    }

    async function soundHorn() {
      await fetch('/horn');
    }

    // Touch & Click Event Handlers (Tap to drive)
    document.querySelectorAll('.ctrl-btn').forEach(btn => {
      const cmd = btn.getAttribute('data-cmd');
      
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
        if (cmd !== 'S') btn.classList.add('active');
        sendCmd(cmd);
      });
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'w' || key === 'arrowup') sendCmd('F');
      else if (key === 's' || key === 'arrowdown') sendCmd('B');
      else if (key === 'a' || key === 'arrowleft') sendCmd('L');
      else if (key === 'd' || key === 'arrowright') sendCmd('R');
      else if (key === ' ') sendCmd('S');
      else if (key === 'h') soundHorn();
      else if (key === 'l') toggleLight();
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) {
        sendCmd('S');
      }
    });

    // Periodic Telemetry Polling (Every 1000ms)
    setInterval(async () => {
      const start = Date.now();
      try {
        const res = await fetch('/status', { cache: 'no-store' });
        const latency = Date.now() - start;
        if (res.ok) {
          const data = await res.json();
          document.getElementById('connState').innerText = 'WI-FI ONLINE';
          document.getElementById('teleBatt').innerText = `${data.battery.volts.toFixed(1)}V (${data.battery.percent}%)`;
          document.getElementById('teleSonar').innerText = `${data.sensors.ultrasonicCm} cm`;
          document.getElementById('teleGps').innerText = data.gps.fix 
            ? `${data.gps.lat.toFixed(4)}°, ${data.gps.lng.toFixed(4)}°`
            : 'SEARCHING GPS';
          document.getElementById('teleZone').innerText = data.geofence.nearestZone || 'OPEN FIELD';
          document.getElementById('teleDht').innerText = `${data.sensors.tempC.toFixed(0)}°C | ${data.sensors.humPct.toFixed(0)}%`;
          document.getElementById('teleSys').innerText = `${Math.round(data.system.freeHeap/1024)} KB | ${latency}ms`;
        }
      } catch (e) {
        document.getElementById('connState').innerText = 'RECONNECTING...';
      }
    }, 1000);
  </script>
</body>
</html>
)rawliteral";

// =========================================================================================
// 8. ASYNCHRONOUS HTTP REST SERVER API (Core 0)
// =========================================================================================
void handleCors() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, X-Device-Token, Authorization");
}

bool authenticateRequest() {
  handleCors();
  if (strlen(DEVICE_AUTH_TOKEN) == 0) return true;
  if (server.hasHeader("X-Device-Token") && server.header("X-Device-Token").equals(DEVICE_AUTH_TOKEN)) return true;
  if (server.hasHeader("Authorization") && server.header("Authorization").endsWith(DEVICE_AUTH_TOKEN)) return true;
  server.send(401, "application/json", "{\"error\":\"Unauthorized\",\"message\":\"Invalid X-Device-Token\"}");
  return false;
}

void handleRoot() {
  handleCors();
  server.send_P(200, "text/html", INDEX_HTML);
}

void handleControl() {
  handleCors();
  if (!authenticateRequest()) return;

  String cmdVerb = "S";
  int pwmVal = botState.userPwmTarget;

  // 1. Check Query String params (/control?cmd=FORWARD&pwm=200 or /cmd?dir=F)
  if (server.hasArg("cmd")) cmdVerb = server.arg("cmd");
  else if (server.hasArg("dir")) cmdVerb = server.arg("dir");

  if (server.hasArg("pwm")) pwmVal = server.arg("pwm").toInt();
  else if (server.hasArg("speed")) pwmVal = server.arg("speed").toInt();

  // 2. Check JSON Body if POST payload provided
  if (server.hasArg("plain")) {
    String body = server.arg("plain");
    
    // Parse "cmd" or "dir"
    int cmdIdx = body.indexOf("\"cmd\":");
    if (cmdIdx < 0) cmdIdx = body.indexOf("\"dir\":");
    if (cmdIdx >= 0) {
      int start = body.indexOf('"', cmdIdx + 6);
      int end = body.indexOf('"', start + 1);
      if (start >= 0 && end > start) {
        cmdVerb = body.substring(start + 1, end);
      }
    }

    // Parse "pwm" or "speed"
    int pwmIdx = body.indexOf("\"pwm\":");
    if (pwmIdx < 0) pwmIdx = body.indexOf("\"speed\":");
    if (pwmIdx >= 0) {
      int comma = body.indexOf(',', pwmIdx);
      int brace = body.indexOf('}', pwmIdx);
      int end = (comma > 0 && comma < brace) ? comma : brace;
      if (end > pwmIdx) {
        pwmVal = body.substring(pwmIdx + 6, end).toInt();
      }
    }
  }

  processCommandVerb(cmdVerb, pwmVal);
  server.send(200, "application/json", "{\"status\":\"OK\",\"cmd\":\"" + cmdVerb + "\",\"pwm\":" + String(botState.userPwmTarget) + "}");
}

void handleSpeed() {
  handleCors();
  if (server.hasArg("val")) {
    int val = constrain(server.arg("val").toInt(), 0, 255);
    setMotorSpeed(val);
    server.send(200, "application/json", "{\"status\":\"OK\",\"speedPWM\":" + String(val) + "}");
  } else {
    server.send(400, "application/json", "{\"error\":\"Missing 'val' argument\"}");
  }
}

void handleControlMode() {
  handleCors();
  server.send(200, "application/json", "{\"mode\":\"MANUAL\",\"system\":\"WIFI_TELEOPERATION\"}");
}

void handleHorn() {
  handleCors();
  if (!authenticateRequest()) return;
  soundHorn();
  server.send(200, "application/json", "{\"status\":\"HORN_TRIGGERED\"}");
}

void handleLight() {
  handleCors();
  if (!authenticateRequest()) return;
  bool nextState = !botState.lightActive;
  if (server.hasArg("state")) {
    nextState = server.arg("state").toInt() > 0;
  } else if (server.hasArg("plain")) {
    String body = server.arg("plain");
    if (body.indexOf("true") >= 0 || body.indexOf("1") >= 0) nextState = true;
    else if (body.indexOf("false") >= 0 || body.indexOf("0") >= 0) nextState = false;
  }
  setHeadlight(nextState);
  server.send(200, "application/json", "{\"status\":\"OK\",\"lightActive\":" + String(botState.lightActive ? "true" : "false") + "}");
}

void handleStatus() {
  handleCors();
  char jsonBuf[1024];
  if (xSemaphoreTake(botStateMutex, pdMS_TO_TICKS(30)) == pdTRUE) {
    snprintf(jsonBuf, sizeof(jsonBuf),
      "{"
        "\"botId\":\"%s\","
        "\"firmware\":\"%s\","
        "\"mode\":\"WIFI_MANUAL\","
        "\"pwm\":%d,"
        "\"userPwmTarget\":%d,"
        "\"emergencyStopped\":%s,"
        "\"stopReason\":\"%s\","
        "\"lightActive\":%s,"
        "\"wifiConnected\":true,"
        "\"gps\":{\"fix\":%s,\"lat\":%.6f,\"lng\":%.6f,\"speedKmh\":%.2f,\"satellites\":%d,\"hdop\":%.2f},"
        "\"geofence\":{\"inside\":%s,\"hornBlocked\":%s,\"nearestZone\":\"%s\",\"distanceM\":%.1f},"
        "\"sensors\":{\"ultrasonicCm\":%ld,\"obstacle\":%s,\"irLeft\":%s,\"irRight\":%s,\"tempC\":%.1f,\"humPct\":%.1f},"
        "\"battery\":{\"volts\":%.2f,\"percent\":%d},"
        "\"system\":{\"freeHeap\":%u,\"wifiRssi\":%d,\"maxLoopUs\":%lu,\"totalCmds\":%u}"
      "}",
      BOT_ID,
      FIRMWARE_VERSION,
      botState.currentPwm,
      botState.userPwmTarget,
      botState.emergencyStopped ? "true" : "false",
      botState.stopReason.c_str(),
      botState.lightActive ? "true" : "false",
      botState.gpsFix ? "true" : "false",
      botState.latitude,
      botState.longitude,
      botState.speedKmh,
      botState.satellites,
      botState.hdop,
      botState.insideGeofence ? "true" : "false",
      botState.hornBlocked ? "true" : "false",
      botState.activeZoneName.c_str(),
      botState.distanceToNearestZone,
      botState.ultrasonicDistanceCm,
      botState.isObstacleDetected ? "true" : "false",
      botState.irFrontLeft ? "true" : "false",
      botState.irFrontRight ? "true" : "false",
      isnan(botState.temperatureC) ? 0.0f : botState.temperatureC,
      isnan(botState.humidityPct) ? 0.0f : botState.humidityPct,
      botState.batteryVoltageV,
      botState.batteryPercent,
      ESP.getFreeHeap(),
      WiFi.RSSI(),
      rtMetrics.maxLoopTimeUs,
      botState.totalCommandsExecuted
    );
    xSemaphoreGive(botStateMutex);
  } else {
    snprintf(jsonBuf, sizeof(jsonBuf), "{\"error\":\"Mutex lock timeout\"}");
  }
  server.send(200, "application/json", jsonBuf);
}

void handleHealth() {
  handleCors();
  server.send(200, "application/json", "{\"status\":\"HEALTHY\",\"freeHeap\":" + String(ESP.getFreeHeap()) + ",\"uptimeSec\":" + String(millis() / 1000) + "}");
}

void handleGeofenceSync() {
  handleCors();
  if (!authenticateRequest()) return;
  server.send(200, "application/json", "{\"status\":\"GEOFENCE_SYNCED\",\"zonesCount\":" + String(numGeofenceZones) + "}");
}

// =========================================================================================
// 9. UNIFIED FREERTOS CORE 0 BACKGROUND SERVICE TASK (Sensors & Telemetry Only)
// =========================================================================================
void core0ServiceTask(void* pvParameters) {
  unsigned long lastSensorPoll = 0;
  unsigned long lastDhtPoll = 0;
  unsigned long lastBatteryPoll = 0;
  unsigned long lastTelemetryPoll = 0;
  unsigned long lastWifiStateCheck = 0;

  for (;;) {
    unsigned long now = millis();

    // 1. Dynamic Wi-Fi Connection Management & Reconnect
    if (now - lastWifiStateCheck >= 1000) {
      lastWifiStateCheck = now;
      wl_status_t status = WiFi.status();

      if (status == WL_CONNECTED && currentWifiState != WIFI_STATE_CONNECTED) {
        currentWifiState = WIFI_STATE_CONNECTED;
        server.begin();
        ArduinoOTA.setHostname("reckonbot-v2-mcu");
        ArduinoOTA.onStart([]() { stopMotors(); });
        ArduinoOTA.begin();
        Serial.printf("\n[✓] Wi-Fi Connected (Background) : IP %s | RSSI: %d dBm\n", WiFi.localIP().toString().c_str(), WiFi.RSSI());
        Serial.printf("[✓] HTTP Web Server              : Listening on Port %u\n", HTTP_PORT);
      } else if (status != WL_CONNECTED && currentWifiState == WIFI_STATE_CONNECTED) {
        currentWifiState = WIFI_STATE_CONNECTING;
        Serial.println("[!] Wi-Fi Disconnected -> Retrying connection in background...");
      }
    }

    // 2. Process HTTP Server & ArduinoOTA Requests when connected
    if (currentWifiState == WIFI_STATE_CONNECTED) {
      server.handleClient();
      ArduinoOTA.handle();
    }

    // 3. Ingest GPS NMEA sentences from Hardware Serial UART2
    while (gpsSerial.available() > 0) {
      char c = (char)gpsSerial.read();
      if (gps.encode(c)) {
        if (gps.location.isValid() && gps.location.age() < 2000) {
          botState.gpsFix = true;
          botState.latitude = gps.location.lat();
          botState.longitude = gps.location.lng();
          botState.altitudeM = (float)gps.altitude.meters();
          botState.speedKmh = (float)gps.speed.kmph();
          botState.satellites = gps.satellites.value();
          botState.hdop = (float)gps.hdop.hdop();
        } else {
          botState.gpsFix = false;
        }
      }
    }

    // 4. Spatial Geofence Rules Evaluation (Telemetry Reporting Only)
    evaluateGeofence();

    // 5. Poll Ultrasonic & IR Sensors every 100ms (Telemetry Reporting Only)
    if (now - lastSensorPoll >= 100) {
      lastSensorPoll = now;
      readSensorsTelemetry();
    }

    // 6. Poll DHT11 Environmental Sensor every 3000ms
    if (now - lastDhtPoll >= 3000) {
      lastDhtPoll = now;
      float t = dht.readTemperature();
      float h = dht.readHumidity();
      if (!isnan(t) && !isnan(h)) {
        botState.temperatureC = t;
        botState.humidityPct = h;
        speedOfSoundCmPerUs = (331.3f + (0.606f * t)) * 0.0001f;
      }
    }

    // 7. Poll Battery Voltage every 1000ms
    if (now - lastBatteryPoll >= 1000) {
      lastBatteryPoll = now;
      readBattery();
    }

    // 8. Dispatch Cloud Telemetry every 1000ms with strict timeout
    if (currentWifiState == WIFI_STATE_CONNECTED && (now - lastTelemetryPoll >= 1000)) {
      lastTelemetryPoll = now;
      HTTPClient http;
      http.setTimeout(300);
      http.setConnectTimeout(300);
      if (http.begin(GATEWAY_URL)) {
        http.addHeader("Content-Type", "application/json");
        if (strlen(DEVICE_AUTH_TOKEN) > 0) {
          http.addHeader("X-Device-Token", DEVICE_AUTH_TOKEN);
        }

        char postBuf[600];
        snprintf(postBuf, sizeof(postBuf),
          "{\"botId\":\"%s\",\"lat\":%.6f,\"lng\":%.6f,\"speedKmh\":%.2f,\"battV\":%.2f,\"battPct\":%d,\"tempC\":%.1f,\"obsDist\":%ld,\"insideGeo\":%s}",
          BOT_ID,
          botState.latitude,
          botState.longitude,
          botState.speedKmh,
          botState.batteryVoltageV,
          botState.batteryPercent,
          isnan(botState.temperatureC) ? 0.0f : botState.temperatureC,
          botState.ultrasonicDistanceCm,
          botState.insideGeofence ? "true" : "false"
        );

        http.POST(postBuf);
        http.end();
      }
    }

    // Yield execution to allow Wi-Fi Baseband Interrupts on CPU0
    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

// =========================================================================================
// 10. SETUP & INITIALIZATION ROUTINE
// =========================================================================================
void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0); // Suppress brownout detector during Wi-Fi RF peaks
  setCpuFrequencyMhz(240);                   // 240 MHz dual-core clock frequency

  Serial.begin(115200);
  delay(100);

  Serial.println("\n\n=================================================================");
  Serial.printf("🤖 ReckonBot Pure Wi-Fi Firmware %s\n", FIRMWARE_VERSION);
  Serial.println("=================================================================");

  botStateMutex = xSemaphoreCreateMutex();

  // GPIO Pin Direction Configuration
  pinMode(PIN_MOTOR_IN1, OUTPUT);
  pinMode(PIN_MOTOR_IN2, OUTPUT);
  pinMode(PIN_MOTOR_IN3, OUTPUT);
  pinMode(PIN_MOTOR_IN4, OUTPUT);
  pinMode(PIN_LIGHT, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_US_TRIG, OUTPUT);
  pinMode(PIN_US_ECHO, INPUT);
  pinMode(PIN_IR_LEFT, INPUT_PULLUP);
  pinMode(PIN_IR_RIGHT, INPUT_PULLUP);
  pinMode(PIN_BATTERY_ADC, INPUT);

  // Initial Safe States
  digitalWrite(PIN_MOTOR_IN1, LOW);
  digitalWrite(PIN_MOTOR_IN2, LOW);
  digitalWrite(PIN_MOTOR_IN3, LOW);
  digitalWrite(PIN_MOTOR_IN4, LOW);
  digitalWrite(PIN_LIGHT, LOW);
  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_US_TRIG, LOW);

  // Configure 1 kHz LEDC PWM for L298N Motor Enable Lines
#if defined(ESP_ARDUINO_VERSION) && (ESP_ARDUINO_VERSION >= ESP_ARDUINO_VERSION_VAL(3, 0, 0))
  ledcAttach(PIN_MOTOR_ENA, PWM_FREQ_HZ, PWM_RESOLUTION_BITS);
  ledcAttach(PIN_MOTOR_ENB, PWM_FREQ_HZ, PWM_RESOLUTION_BITS);
  ledcWrite(PIN_MOTOR_ENA, 0);
  ledcWrite(PIN_MOTOR_ENB, 0);
#else
  ledcSetup(LEDC_CH_LEFT, PWM_FREQ_HZ, PWM_RESOLUTION_BITS);
  ledcSetup(LEDC_CH_RIGHT, PWM_FREQ_HZ, PWM_RESOLUTION_BITS);
  ledcAttachPin(PIN_MOTOR_ENA, LEDC_CH_LEFT);
  ledcAttachPin(PIN_MOTOR_ENB, LEDC_CH_RIGHT);
  ledcWrite(LEDC_CH_LEFT, 0);
  ledcWrite(LEDC_CH_RIGHT, 0);
#endif

  // UART2 NEO-6M GPS Start (9600 Baud)
  gpsSerial.begin(9600, SERIAL_8N1, PIN_GPS_RX, PIN_GPS_TX);

  // DHT11 Sensor Start
  dht.begin();

  // Load Saved Geofence Configuration from Flash NVS
  loadGeofenceFromNVS();

  // ---------------------------------------------------------------------------------------
  // Wi-Fi Station Connection Setup
  // ---------------------------------------------------------------------------------------
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.setSleep(false);
  WiFi.setTxPower(WIFI_POWER_19_5dBm);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  currentWifiState = WIFI_STATE_CONNECTING;

  Serial.printf("[WIFI] Connecting to SSID '%s' ", WIFI_SSID);
  unsigned long startWifi = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startWifi < 6000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  // Web Server Route Endpoints
  server.on("/", HTTP_GET, handleRoot);
  server.on("/control", handleControl);
  server.on("/cmd", handleControl);
  server.on("/speed", handleSpeed);
  server.on("/control/mode", handleControlMode);
  server.on("/status", HTTP_GET, handleStatus);
  server.on("/horn", handleHorn);
  server.on("/light", handleLight);
  server.on("/health", HTTP_GET, handleHealth);
  server.on("/geofence/sync", handleGeofenceSync);

  // CORS Preflight Handlers
  server.on("/control", HTTP_OPTIONS, []() { handleCors(); server.send(204); });
  server.on("/cmd", HTTP_OPTIONS, []() { handleCors(); server.send(204); });
  server.on("/speed", HTTP_OPTIONS, []() { handleCors(); server.send(204); });
  server.on("/horn", HTTP_OPTIONS, []() { handleCors(); server.send(204); });
  server.on("/light", HTTP_OPTIONS, []() { handleCors(); server.send(204); });
  server.on("/status", HTTP_OPTIONS, []() { handleCors(); server.send(204); });

  const char* headerKeys[] = { "X-Device-Token", "Authorization" };
  server.collectHeaders(headerKeys, sizeof(headerKeys) / sizeof(headerKeys[0]));

  if (WiFi.status() == WL_CONNECTED) {
    currentWifiState = WIFI_STATE_CONNECTED;
    server.begin();
    ArduinoOTA.setHostname("reckonbot-v2-mcu");
    ArduinoOTA.onStart([]() { stopMotors(); });
    ArduinoOTA.begin();
    Serial.printf("[✓] Wi-Fi Connected          : IP %s | RSSI: %d dBm\n", WiFi.localIP().toString().c_str(), WiFi.RSSI());
    Serial.printf("[✓] HTTP Web Server          : Listening on Port %u\n", HTTP_PORT);
    Serial.printf("[✓] Embedded Web Cockpit URL : http://%s/\n", WiFi.localIP().toString().c_str());
  } else {
    currentWifiState = WIFI_STATE_CONNECTING;
    Serial.println("[!] Wi-Fi Initial Timeout   : Will connect automatically in background.");
  }

  // Launch Unified Core 0 Background Service Task (Stack 8192 bytes)
  xTaskCreatePinnedToCore(core0ServiceTask, "Core0Service", 8192, NULL, 1, &core0ServiceTaskHandle, 0);

  Serial.printf("[✓] ReckonBot V2 Firmware %s Online | Free Heap: %u bytes\n\n", FIRMWARE_VERSION, ESP.getFreeHeap());
}

// Dedicated Hard Real-Time Manual Motor Drive Loop & Safety Watchdog (Core 1 @ >200 Hz)
void loop() {
  unsigned long loopStartUs = micros();
  unsigned long now = millis();
  rtMetrics.loopCycles++;

  // 1. Safety Dead-Man Watchdog: Stop motors if no command received for >2s while driving
  if (currentCommand != CMD_STOP) {
    if (now - botState.lastCommandTimestampMs > SAFETY_WATCHDOG_TIMEOUT_MS) {
      Serial.println("[SAFETY-WATCHDOG] Communication heartbeat lost -> Auto-Stopping Motors");
      stopMotors();
      botState.stopReason = "SAFETY_WATCHDOG_TIMEOUT";
    }
  }

  // 2. Acoustic Buzzer Step Engine
  updateBuzzer();

  // Real-Time Execution Metrics
  unsigned long loopExecUs = micros() - loopStartUs;
  if (loopExecUs > rtMetrics.maxLoopTimeUs) {
    rtMetrics.maxLoopTimeUs = loopExecUs;
  }
}
