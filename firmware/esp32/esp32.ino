/**
 * =========================================================================================
 * 🛰️ ReckonBot V2X — Master Drive & SriTu Hobby Bluetooth Controller Firmware (v3.8)
 * =========================================================================================
 * Hardware Target: ESP32 DevKit V1 (30-pin / 38-pin WROOM-32 Dual-Core)
 * Core Compatibility: Arduino ESP32 Core 3.x (with Core 2.x dual-compatibility fallback)
 * Bluetooth Target: "SriTu Hobby" Car Controller App (Bluetooth Remote Mode)
 * Integration: ReckonBot Web Cockpit, Express 5 Gateway, FastAPI AI Guard & SriTu Hobby SPP
 * 
 * SriTu Hobby Command Protocol:
 *   [U] -> Forward     (IN1=HIGH, IN2=LOW,  IN3=HIGH, IN4=LOW)
 *   [D] -> Backward    (IN1=LOW,  IN2=HIGH, IN3=LOW,  IN4=HIGH)
 *   [L] -> Turn Left   (IN1=LOW,  IN2=HIGH, IN3=HIGH, IN4=LOW)
 *   [R] -> Turn Right  (IN1=HIGH, IN2=LOW,  IN3=LOW,  IN4=HIGH)
 *   [S] -> Stop Motors (IN1=LOW,  IN2=LOW,  IN3=LOW,  IN4=LOW)
 * =========================================================================================
 */

#include <WiFi.h>
#include <WebServer.h>
#include <HardwareSerial.h>
#include <TinyGPSPlus.h>
#include <DHT.h>
#include <ArduinoOTA.h>
#include <BluetoothSerial.h>
#include <Preferences.h>
#include <HTTPClient.h>
#include <esp_arduino_version.h>
#include <esp_spp_api.h>
#include <esp_system.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

#if !defined(CONFIG_BT_ENABLED) || !defined(CONFIG_BLUEDROID_ENABLED)
#error "Bluetooth is not enabled in ESP32 SDK configuration! Please select a standard ESP32 Dev Module (WROOM-32)."
#endif

// =========================================================================================
// 0. ENUMS & STRUCT DECLARATIONS
// =========================================================================================
enum DriveCommand {
  CMD_STOP,
  CMD_FORWARD,
  CMD_BACKWARD,
  CMD_LEFT,
  CMD_RIGHT,
  CMD_PIVOT_LEFT,
  CMD_PIVOT_RIGHT,
  CMD_FORWARD_LEFT,
  CMD_FORWARD_RIGHT,
  CMD_BACKWARD_LEFT,
  CMD_BACKWARD_RIGHT
};

enum BtConnectionState {
  BT_DISCONNECTED,
  BT_CONNECTED
};

enum ControlMode {
  MODE_MANUAL,
  MODE_AUTOMATIC
};

enum BuzzerPattern {
  BZ_IDLE,
  BZ_ENTRY,
  BZ_EXIT,
  BZ_BLOCKED_HORN,
  BZ_COLLISION_ALERT,
  BZ_HORN_BEEP
};

enum WifiState {
  WIFI_STATE_DISCONNECTED,
  WIFI_STATE_CONNECTING,
  WIFI_STATE_CONNECTED,
  WIFI_STATE_FAILED,
  WIFI_STATE_RECONNECTING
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
  const char* stopReason;
  bool lightActive;
  
  bool gpsFix;
  double latitude;
  double longitude;
  double altitudeM;
  double speedKmh;
  double hdop;
  int satellites;
  bool insideGeofence;
  bool hornBlocked;
  double distanceToNearestZone;
  char activeZoneName[48];

  long ultrasonicDistanceCm;
  bool isObstacleDetected;
  bool irFrontLeft;
  bool irFrontRight;
  bool irRearLeft;
  bool irRearRight;

  float temperatureC;
  float humidityPct;
  float batteryVoltageV;
  int batteryPercent;
  
  unsigned long lastCommandTimestampMs;
  unsigned long lastSensorTickMs;
  unsigned long lastGpsTickMs;
  unsigned long lastBatteryTickMs;
  unsigned long lastWifiCheckMs;
  int wifiRssiDbm;
  uint32_t freeHeapBytes;
};

// =========================================================================================
// 1. HARDWARE CONFIGURATION & EXACT GPIO MAPPING
// =========================================================================================
const char* FIRMWARE_VERSION  = "v3.8.0-sritu (2026)";
const char* WIFI_SSID         = "Mekesh";
const char* WIFI_PASS         = "12345678";
const uint16_t HTTP_PORT      = 80;
const char* DEVICE_AUTH_TOKEN = ""; // Empty string allows direct REST control
const char* BOT_ID            = "bot1";
const char* BT_DEVICE_NAME    = "ReckonBot";
const char* GATEWAY_URL       = "http://10.1.133.75:5000/api/bot1";

#define CMD_TIMEOUT_MS        1200

// L298N Dual H-Bridge Motor Driver Pins (EXACT PINOUT)
#define PIN_MOTOR_ENA   32  // Left motor speed PWM (LEDC Ch 0)
#define PIN_MOTOR_IN1   27  // Left motor forward
#define PIN_MOTOR_IN2   26  // Left motor reverse
#define PIN_MOTOR_IN3   25  // Right motor forward
#define PIN_MOTOR_IN4   33  // Right motor reverse
#define PIN_MOTOR_ENB   14  // Right motor speed PWM (LEDC Ch 1)

// Motor Direction Inversion Flags (Software fix for inverted motor wiring)
#define LEFT_MOTOR_REVERSED   false
#define RIGHT_MOTOR_REVERSED  false

// Sensors & Auxiliary Pins
#define PIN_GPS_RX      16  // NEO-6M GPS TX -> ESP32 RX2
#define PIN_GPS_TX      17  // Spare / Unused
#define PIN_US_TRIG     15  // HC-SR04 Trigger
#define PIN_US_ECHO     34  // HC-SR04 Echo (Input Only via Divider)
#define PIN_IR_LEFT     13  // Front-Left IR (Active LOW)
#define PIN_IR_RIGHT    18  // Front-Right IR (Active LOW)
#define PIN_DHT_DATA    19  // DHT11 Environmental Data
#define PIN_HORN_BTN     4  // Physical Tactile Horn Button (Active LOW)
#define PIN_BUZZER       5  // Active Buzzer Driver Transistor
#define PIN_LIGHT       21  // Headlights Relay (Active HIGH)
#define PIN_BATTERY_ADC 35  // 3S Li-Ion Divider Input (ADC1 Ch 7)

// PWM & Calibration Constants
#define PWM_FREQ          1000 // 1 kHz PWM frequency
#define PWM_RES              8 // 8-bit resolution (0 - 255)
#define LEDC_CH_LEFT         0
#define LEDC_CH_RIGHT        1

// Default SriTu Hobby motor speed
uint8_t motorSpeed = 200; // Default nominal speed (0-255)
#define SPEED_RESTRICTED   100 // Speed clamp inside quiet geofence zones
#define SAFE_DISTANCE_CM    20 // Ultrasonic auto-brake distance
#define DHT_TYPE         DHT11
#define US_TIMEOUT_US     8800 // ~150cm max range

#define BATTERY_R1       100000.0f
#define BATTERY_R2        27000.0f
#define ADC_REF_VOLTAGE       3.3f
#define ADC_MAX_VALUE      4095.0f
#define BATT_V_MIN            9.0f
#define BATT_V_MAX           12.6f

// =========================================================================================
// 2. GLOBAL OBJECTS & STATE
// =========================================================================================
BluetoothSerial SerialBT;
WebServer server(HTTP_PORT);
Preferences geofencePrefs;
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);
DHT dht(PIN_DHT_DATA, DHT_TYPE);

#define MAX_GEOFENCE_ZONES 10
GeoZone geofenceZones[MAX_GEOFENCE_ZONES];
int numGeofenceZones = 0;
uint32_t geofenceConfigVersion = 0;

DriveCommand currentCommand = CMD_STOP;
BtConnectionState btConnectionState = BT_DISCONNECTED;
ControlMode activeControlMode = MODE_MANUAL;
volatile WifiState currentWifiState = WIFI_STATE_DISCONNECTED;

static float speedOfSoundCmPerUs = 0.034342f;
portMUX_TYPE stateSpinlock = portMUX_INITIALIZER_UNLOCKED;
TaskHandle_t telemetryTaskHandle = NULL;

BuzzerPattern buzzerState = BZ_IDLE;
unsigned long buzzerTimerMs = 0;
int buzzerStep = 0;

VehicleStatus botState = {
  .currentPwm = 0,
  .userPwmTarget = 200,
  .emergencyStopped = false,
  .stopReason = "NONE",
  .lightActive = false,
  .gpsFix = false,
  .latitude = 0.0,
  .longitude = 0.0,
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
  .irRearLeft = false,
  .irRearRight = false,
  .temperatureC = NAN,
  .humidityPct = NAN,
  .batteryVoltageV = 12.2f,
  .batteryPercent = 88,
  .lastCommandTimestampMs = 0,
  .lastSensorTickMs = 0,
  .lastGpsTickMs = 0,
  .lastBatteryTickMs = 0,
  .lastWifiCheckMs = 0,
  .wifiRssiDbm = -50,
  .freeHeapBytes = 200000
};

// Forward Function Prototypes
void forward();
void backward();
void left();
void right();
void stopMotors();
void setMotorSpeed(uint8_t speed);
void executeDrive(DriveCommand cmd, int customPwm = -1);
void bluetoothControl();
void triggerBuzzerPattern(BuzzerPattern pattern);
void evaluateGeofence();
void readBattery();
void readSensors();
void setHeadlight(bool state);
void soundHorn();

// =========================================================================================
// 3. MODULAR L298N MOTOR CONTROL FUNCTIONS
// =========================================================================================
void setMotorOutputs(int in1, int in2, int in3, int in4, int pwmL, int pwmR) {
  if (LEFT_MOTOR_REVERSED) { int t = in1; in1 = in2; in2 = t; }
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
  motorSpeed = speed;
  botState.userPwmTarget = speed;
  if (currentCommand != CMD_STOP) {
    executeDrive(currentCommand, speed);
  }
}

void executeDrive(DriveCommand cmd, int customPwm) {
  currentCommand = cmd;
  botState.lastCommandTimestampMs = millis();
  if (customPwm > 0 && customPwm <= 255) {
    botState.userPwmTarget = customPwm;
  }

  int effectivePwm = botState.userPwmTarget;
  if (botState.insideGeofence && effectivePwm > SPEED_RESTRICTED) {
    effectivePwm = SPEED_RESTRICTED;
  }

  if (botState.emergencyStopped) {
    botState.currentPwm = 0;
    setMotorOutputs(LOW, LOW, LOW, LOW, 0, 0);
    return;
  }

  int turnInnerPwm = (int)(effectivePwm * 0.25f);
  switch (cmd) {
    case CMD_FORWARD:
      if (activeControlMode == MODE_AUTOMATIC && (botState.ultrasonicDistanceCm < SAFE_DISTANCE_CM || botState.irFrontLeft || botState.irFrontRight)) {
        botState.currentPwm = 0;
        setMotorOutputs(LOW, LOW, LOW, LOW, 0, 0);
      } else {
        botState.currentPwm = effectivePwm;
        setMotorOutputs(HIGH, LOW, HIGH, LOW, effectivePwm, effectivePwm);
      }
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
      if (activeControlMode == MODE_AUTOMATIC && (botState.ultrasonicDistanceCm < SAFE_DISTANCE_CM || botState.irFrontLeft || botState.irFrontRight)) {
        botState.currentPwm = 0;
        setMotorOutputs(LOW, LOW, LOW, LOW, 0, 0);
      } else {
        botState.currentPwm = effectivePwm;
        setMotorOutputs(HIGH, LOW, HIGH, LOW, turnInnerPwm, effectivePwm);
      }
      break;

    case CMD_FORWARD_RIGHT:
      if (activeControlMode == MODE_AUTOMATIC && (botState.ultrasonicDistanceCm < SAFE_DISTANCE_CM || botState.irFrontLeft || botState.irFrontRight)) {
        botState.currentPwm = 0;
        setMotorOutputs(LOW, LOW, LOW, LOW, 0, 0);
      } else {
        botState.currentPwm = effectivePwm;
        setMotorOutputs(HIGH, LOW, HIGH, LOW, effectivePwm, turnInnerPwm);
      }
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

// Named Directional Helpers
void forward()    { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_FORWARD); }
void backward()   { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_BACKWARD); }
void left()       { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_LEFT); }
void right()      { botState.emergencyStopped = false; botState.stopReason = "NONE"; executeDrive(CMD_RIGHT); }
void stopMotors() { executeDrive(CMD_STOP); }

// =========================================================================================
// 4. SRITU HOBBY BLUETOOTH CAR CONTROLLER DISPATCHER
// =========================================================================================
void onBluetoothEvent(esp_spp_cb_event_t event, esp_spp_cb_param_t *param) {
  if (event == ESP_SPP_SRV_OPEN_EVT) {
    btConnectionState = BT_CONNECTED;
    botState.lastCommandTimestampMs = millis();
    Serial.println("[BLUETOOTH] SriTu Hobby App Connected.");
  } else if (event == ESP_SPP_CLOSE_EVT) {
    btConnectionState = BT_DISCONNECTED;
    stopMotors();
    botState.stopReason = "BLUETOOTH_DISCONNECTED";
    Serial.println("[BLUETOOTH] SriTu Hobby App Disconnected. Motors halted.");
  }
}

void bluetoothControl() {
  while (SerialBT.available() > 0) {
    char cmd = (char)SerialBT.read();

    // Ignore newline, carriage return, and space delimiters
    if (cmd == '\r' || cmd == '\n' || cmd == ' ' || cmd == '\t') {
      continue;
    }

    activeControlMode = MODE_MANUAL;
    Serial.printf("[SRITU-BT] Received: '%c'\n", cmd);

    // SriTu Hobby Protocol Parser
    switch (cmd) {
      case 'U':
      case 'u':
        forward();
        break;

      case 'D':
      case 'd':
        backward();
        break;

      case 'L':
      case 'l':
        left();
        break;

      case 'R':
      case 'r':
        right();
        break;

      case 'S':
      case 's':
        stopMotors();
        break;

      default:
        Serial.printf("[SRITU-BT] Unknown command '%c' ignored.\n", cmd);
        break;
    }
  }
}

// =========================================================================================
// 5. UNIFIED HIGH-SPEED TELEMETRY SERIALIZER
// =========================================================================================
const char* getCmdDirectionStr(DriveCommand cmd) {
  switch (cmd) {
    case CMD_FORWARD:         return "FORWARD";
    case CMD_BACKWARD:        return "BACKWARD";
    case CMD_LEFT:
    case CMD_PIVOT_LEFT:      return "LEFT";
    case CMD_RIGHT:
    case CMD_PIVOT_RIGHT:     return "RIGHT";
    case CMD_FORWARD_LEFT:    return "FORWARD_LEFT";
    case CMD_FORWARD_RIGHT:   return "FORWARD_RIGHT";
    case CMD_BACKWARD_LEFT:   return "BACKWARD_LEFT";
    case CMD_BACKWARD_RIGHT:  return "BACKWARD_RIGHT";
    case CMD_STOP:
    default:                  return "STOP";
  }
}

size_t serializeTelemetryJson(char* buf, size_t maxLen, const VehicleStatus& st, DriveCommand cmd, bool includeFullRoot = true) {
  int pwmL = (cmd == CMD_STOP || st.emergencyStopped) ? 0 : st.currentPwm;
  int pwmR = pwmL;
  if (cmd == CMD_FORWARD_LEFT) { pwmL = (int)(pwmL * 0.25f); }
  else if (cmd == CMD_FORWARD_RIGHT) { pwmR = (int)(pwmR * 0.25f); }

  const char* dirStr = getCmdDirectionStr(cmd);
  float temp = isnan(st.temperatureC) ? 25.0f : st.temperatureC;
  float hum = isnan(st.humidityPct) ? 50.0f : st.humidityPct;
  unsigned long now = millis();
  unsigned long uptimeSec = now / 1000;

  if (includeFullRoot) {
    return snprintf(buf, maxLen,
      "{"
        "\"status\":\"online\","
        "\"botId\":\"%s\","
        "\"timestamp\":\"%lu\","
        "\"uptime\":%lu,"
        "\"uptimeSec\":%lu,"
        "\"dir\":\"%s\","
        "\"emergencyStopped\":%s,"
        "\"stopReason\":\"%s\","
        "\"light\":%s,"
        "\"gps\":{\"latitude\":%.6f,\"longitude\":%.6f,\"altitude\":%.1f,\"speedKmh\":%.1f,\"satellites\":%d,\"hdop\":%.2f,\"hasFix\":%s},"
        "\"motors\":{\"leftPWM\":%d,\"rightPWM\":%d,\"direction\":\"%s\"},"
        "\"ultrasonic\":{\"distanceCm\":%ld,\"isObstacleDetected\":%s},"
        "\"ir\":{\"frontLeft\":%s,\"frontRight\":%s,\"rearLeft\":false,\"rearRight\":false},"
        "\"environment\":{\"temperatureC\":%.1f,\"humidityPercent\":%.1f},"
        "\"battery\":{\"voltageV\":%.2f,\"percentEstimate\":%d},"
        "\"geofence\":{\"insideRestrictedZone\":%s,\"nearestZoneName\":\"%s\",\"distanceToZoneM\":%.1f,\"isHornBlocked\":%s},"
        "\"system\":{\"uptimeMs\":%lu,\"freeHeapBytes\":%u,\"wifiRssiDbm\":%d}"
      "}",
      BOT_ID, now, uptimeSec, uptimeSec, dirStr,
      st.emergencyStopped ? "true" : "false", st.stopReason, st.lightActive ? "true" : "false",
      st.latitude, st.longitude, st.altitudeM, st.speedKmh, st.satellites, st.hdop, st.gpsFix ? "true" : "false",
      pwmL, pwmR, dirStr,
      st.ultrasonicDistanceCm, st.isObstacleDetected ? "true" : "false",
      st.irFrontLeft ? "true" : "false", st.irFrontRight ? "true" : "false",
      temp, hum, st.batteryVoltageV, st.batteryPercent,
      st.insideGeofence ? "true" : "false", st.activeZoneName, st.distanceToNearestZone, st.hornBlocked ? "true" : "false",
      now, ESP.getFreeHeap(), WiFi.RSSI()
    );
  } else {
    return snprintf(buf, maxLen,
      "{"
        "\"botId\":\"%s\","
        "\"timestamp\":\"%lu\","
        "\"gps\":{\"latitude\":%.6f,\"longitude\":%.6f,\"altitude\":%.1f,\"speedKmh\":%.1f,\"satellites\":%d,\"hdop\":%.2f,\"hasFix\":%s},"
        "\"motors\":{\"leftPWM\":%d,\"rightPWM\":%d,\"direction\":\"%s\"},"
        "\"ultrasonic\":{\"distanceCm\":%ld,\"isObstacleDetected\":%s},"
        "\"ir\":{\"frontLeft\":%s,\"frontRight\":%s,\"rearLeft\":false,\"rearRight\":false},"
        "\"environment\":{\"temperatureC\":%.1f,\"humidityPercent\":%.1f},"
        "\"battery\":{\"voltageV\":%.2f,\"percentEstimate\":%d},"
        "\"geofence\":{\"insideRestrictedZone\":%s,\"nearestZoneName\":\"%s\",\"distanceToZoneM\":%.1f,\"isHornBlocked\":%s},"
        "\"system\":{\"uptimeMs\":%lu,\"freeHeapBytes\":%u,\"wifiRssiDbm\":%d}"
      "}",
      BOT_ID, now,
      st.latitude, st.longitude, st.altitudeM, st.speedKmh, st.satellites, st.hdop, st.gpsFix ? "true" : "false",
      pwmL, pwmR, dirStr,
      st.ultrasonicDistanceCm, st.isObstacleDetected ? "true" : "false",
      st.irFrontLeft ? "true" : "false", st.irFrontRight ? "true" : "false",
      temp, hum, st.batteryVoltageV, st.batteryPercent,
      st.insideGeofence ? "true" : "false", st.activeZoneName, st.distanceToNearestZone, st.hornBlocked ? "true" : "false",
      now, ESP.getFreeHeap(), WiFi.RSSI()
    );
  }
}

// =========================================================================================
// 6. GEOFENCE LOCATIONS & HIGH-SPEED BINARY NVS
// =========================================================================================
void loadDefaultGeofences() {
  numGeofenceZones = 4;
  geofenceConfigVersion = 2;

  // 1. KEC EEE & EIE Department
  strncpy(geofenceZones[0].id, "zone-1", sizeof(geofenceZones[0].id) - 1);
  strncpy(geofenceZones[0].name, "KEC EEE & EIE Department", sizeof(geofenceZones[0].name) - 1);
  geofenceZones[0].lat = 11.27433137163663;
  geofenceZones[0].lon = 77.60776507670889;
  geofenceZones[0].radiusMeters = 70.0f;
  geofenceZones[0].speedLimitPWM = 100;
  geofenceZones[0].isQuietZone = true;
  geofenceZones[0].isRestricted = true;

  // 2. KEC IT Park & Kongu TBI Centre
  strncpy(geofenceZones[1].id, "zone-2", sizeof(geofenceZones[1].id) - 1);
  strncpy(geofenceZones[1].name, "KEC IT Park & Kongu TBI Centre", sizeof(geofenceZones[1].name) - 1);
  geofenceZones[1].lat = 11.27358246213858;
  geofenceZones[1].lon = 77.60712068618346;
  geofenceZones[1].radiusMeters = 60.0f;
  geofenceZones[1].speedLimitPWM = 120;
  geofenceZones[1].isQuietZone = false;
  geofenceZones[1].isRestricted = true;

  // 3. Kongu Bus Stand
  strncpy(geofenceZones[2].id, "zone-3", sizeof(geofenceZones[2].id) - 1);
  strncpy(geofenceZones[2].name, "Kongu Bus Stand", sizeof(geofenceZones[2].name) - 1);
  geofenceZones[2].lat = 11.273336035444302;
  geofenceZones[2].lon = 77.60783613039241;
  geofenceZones[2].radiusMeters = 50.0f;
  geofenceZones[2].speedLimitPWM = 80;
  geofenceZones[2].isQuietZone = false;
  geofenceZones[2].isRestricted = true;

  // 4. KVITT Trust Building
  strncpy(geofenceZones[3].id, "zone-4", sizeof(geofenceZones[3].id) - 1);
  strncpy(geofenceZones[3].name, "KVITT Trust Building", sizeof(geofenceZones[3].name) - 1);
  geofenceZones[3].lat = 11.273800223997624;
  geofenceZones[3].lon = 77.60768977182664;
  geofenceZones[3].radiusMeters = 45.0f;
  geofenceZones[3].speedLimitPWM = 0;
  geofenceZones[3].isQuietZone = true;
  geofenceZones[3].isRestricted = true;

  Serial.printf("[✓] Loaded %d KEC campus default zones into RAM.\n", numGeofenceZones);
}

void saveGeofenceToNVS() {
  if (!geofencePrefs.begin("reckon_geo", false)) return;
  geofencePrefs.putUInt("ver", geofenceConfigVersion);
  geofencePrefs.putUChar("cnt", (uint8_t)numGeofenceZones);
  geofencePrefs.putBytes("zdata", geofenceZones, numGeofenceZones * sizeof(GeoZone));
  geofencePrefs.end();
  Serial.printf("[NVS] Committed %d geofences in 1 binary block (ver: %u).\n", numGeofenceZones, geofenceConfigVersion);
}

void loadGeofenceFromNVS() {
  if (!geofencePrefs.begin("reckon_geo", true)) {
    loadDefaultGeofences();
    saveGeofenceToNVS();
    return;
  }

  uint8_t count = geofencePrefs.getUChar("cnt", 0);
  uint32_t ver = geofencePrefs.getUInt("ver", 0);

  if (count == 0 || count > MAX_GEOFENCE_ZONES || (ver <= 1 && count <= 3)) {
    geofencePrefs.end();
    loadDefaultGeofences();
    saveGeofenceToNVS();
    return;
  }

  size_t bytesRead = geofencePrefs.getBytes("zdata", geofenceZones, count * sizeof(GeoZone));
  geofencePrefs.end();

  if (bytesRead != count * sizeof(GeoZone)) {
    loadDefaultGeofences();
    saveGeofenceToNVS();
    return;
  }

  numGeofenceZones = count;
  geofenceConfigVersion = ver;
  Serial.printf("[NVS] Loaded %d dynamic zones from binary block (ver: %u).\n", numGeofenceZones, geofenceConfigVersion);
}

bool parseAndApplyGeofenceJson(const char* json, size_t jsonLen) {
  if (json == nullptr || jsonLen < 10) return false;

  GeoZone tempZones[MAX_GEOFENCE_ZONES];
  int parsedCount = 0;
  uint32_t parsedVersion = millis() / 1000;

  const char* verPtr = strstr(json, "\"version\":");
  if (verPtr) parsedVersion = (uint32_t)strtoul(verPtr + 10, NULL, 10);

  const char* arrayStart = strchr(json, '[');
  const char* arrayEnd = strrchr(json, ']');
  if (!arrayStart || !arrayEnd || arrayEnd <= arrayStart) return false;

  const char* cursor = arrayStart + 1;
  while (cursor < arrayEnd && parsedCount < MAX_GEOFENCE_ZONES) {
    const char* objStart = strchr(cursor, '{');
    if (!objStart || objStart >= arrayEnd) break;
    const char* objEnd = strchr(objStart, '}');
    if (!objEnd || objEnd > arrayEnd) break;
    cursor = objEnd + 1;

    GeoZone z;
    strncpy(z.id, "zone", sizeof(z.id) - 1);
    strncpy(z.name, "Zone", sizeof(z.name) - 1);
    z.lat = 0.0; z.lon = 0.0; z.radiusMeters = 50.0f; z.speedLimitPWM = 100;
    z.isQuietZone = false; z.isRestricted = true;

    const char* idPtr = strstr(objStart, "\"id\":");
    if (idPtr && idPtr < objEnd) {
      const char* q1 = strchr(idPtr + 5, '\"');
      if (q1 && q1 < objEnd) {
        const char* q2 = strchr(q1 + 1, '\"');
        if (q2 && q2 <= objEnd) {
          size_t len = (size_t)(q2 - (q1 + 1));
          if (len >= sizeof(z.id)) len = sizeof(z.id) - 1;
          memcpy(z.id, q1 + 1, len);
          z.id[len] = '\0';
        }
      }
    }

    const char* namePtr = strstr(objStart, "\"name\":");
    if (namePtr && namePtr < objEnd) {
      const char* q1 = strchr(namePtr + 7, '\"');
      if (q1 && q1 < objEnd) {
        const char* q2 = strchr(q1 + 1, '\"');
        if (q2 && q2 <= objEnd) {
          size_t len = (size_t)(q2 - (q1 + 1));
          if (len >= sizeof(z.name)) len = sizeof(z.name) - 1;
          memcpy(z.name, q1 + 1, len);
          z.name[len] = '\0';
        }
      }
    }

    const char* latPtr = strstr(objStart, "\"lat\":");
    if (!latPtr || latPtr > objEnd) latPtr = strstr(objStart, "\"latitude\":");
    if (latPtr && latPtr < objEnd) {
      const char* n = strchr(latPtr, ':');
      if (n && n < objEnd) z.lat = strtod(n + 1, NULL);
    }

    const char* lonPtr = strstr(objStart, "\"lon\":");
    if (!lonPtr || lonPtr > objEnd) lonPtr = strstr(objStart, "\"longitude\":");
    if (lonPtr && lonPtr < objEnd) {
      const char* n = strchr(lonPtr, ':');
      if (n && n < objEnd) z.lon = strtod(n + 1, NULL);
    }

    const char* radPtr = strstr(objStart, "\"radiusM\":");
    if (!radPtr || radPtr > objEnd) radPtr = strstr(objStart, "\"radius\":");
    if (radPtr && radPtr < objEnd) {
      const char* n = strchr(radPtr, ':');
      if (n && n < objEnd) z.radiusMeters = strtof(n + 1, NULL);
    }

    const char* pwmPtr = strstr(objStart, "\"speedLimitPWM\":");
    if (pwmPtr && pwmPtr < objEnd) {
      const char* n = strchr(pwmPtr, ':');
      if (n && n < objEnd) z.speedLimitPWM = (uint8_t)strtoul(n + 1, NULL, 10);
    }

    const char* qzPtr = strstr(objStart, "\"isQuietZone\":");
    if (qzPtr && qzPtr < objEnd) z.isQuietZone = (strstr(qzPtr, "true") != NULL && strstr(qzPtr, "true") < objEnd);

    const char* resPtr = strstr(objStart, "\"isRestricted\":");
    if (resPtr && resPtr < objEnd) z.isRestricted = (strstr(resPtr, "true") != NULL && strstr(resPtr, "true") < objEnd);

    if (z.lat < -90.0 || z.lat > 90.0 || z.lon < -180.0 || z.lon > 180.0 || z.radiusMeters < 5.0f || z.radiusMeters > 5000.0f) {
      return false;
    }
    tempZones[parsedCount++] = z;
  }

  if (parsedCount == 0) return false;
  numGeofenceZones = parsedCount;
  geofenceConfigVersion = parsedVersion;
  for (int i = 0; i < parsedCount; i++) geofenceZones[i] = tempZones[i];
  saveGeofenceToNVS();
  return true;
}

void syncGeofenceFromBackend() {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  char urlBuf[128];
  snprintf(urlBuf, sizeof(urlBuf), "%s/geofence", GATEWAY_URL);
  http.begin(urlBuf);
  http.setTimeout(3000);
  if (http.GET() == 200) {
    String payload = http.getString();
    parseAndApplyGeofenceJson(payload.c_str(), payload.length());
  }
  http.end();
}

// =========================================================================================
// 7. AUXILIARY & NON-BLOCKING ACOUSTIC BUZZER ENGINE
// =========================================================================================
void triggerBuzzerPattern(BuzzerPattern pattern) {
  buzzerState = pattern;
  buzzerStep = 0;
  buzzerTimerMs = millis();
}

void soundHorn() {
  if (botState.insideGeofence && botState.hornBlocked) triggerBuzzerPattern(BZ_BLOCKED_HORN);
  else triggerBuzzerPattern(BZ_HORN_BEEP);
}

void setHeadlight(bool state) {
  botState.lightActive = state;
  digitalWrite(PIN_LIGHT, botState.lightActive ? HIGH : LOW);
}

void updateBuzzer() {
  unsigned long now = millis();
  switch (buzzerState) {
    case BZ_HORN_BEEP:
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 80) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 3; buzzerTimerMs = now; }
      else if (buzzerStep == 3 && now - buzzerTimerMs >= 120) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_ENTRY:
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 3; buzzerTimerMs = now; }
      else if (buzzerStep == 3 && now - buzzerTimerMs >= 100) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_EXIT:
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 350) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_BLOCKED_HORN:
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 60) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 60) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 3; buzzerTimerMs = now; }
      else if (buzzerStep == 3 && now - buzzerTimerMs >= 60) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 4; buzzerTimerMs = now; }
      else if (buzzerStep == 4 && now - buzzerTimerMs >= 60) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 5; buzzerTimerMs = now; }
      else if (buzzerStep == 5 && now - buzzerTimerMs >= 60) { digitalWrite(PIN_BUZZER, LOW); buzzerState = BZ_IDLE; }
      break;

    case BZ_COLLISION_ALERT:
      if (buzzerStep == 0) { digitalWrite(PIN_BUZZER, HIGH); buzzerStep = 1; buzzerTimerMs = now; }
      else if (buzzerStep == 1 && now - buzzerTimerMs >= 150) { digitalWrite(PIN_BUZZER, LOW); buzzerStep = 2; buzzerTimerMs = now; }
      else if (buzzerStep == 2 && now - buzzerTimerMs >= 150) { buzzerStep = 0; }
      break;

    case BZ_IDLE:
    default: {
      static bool lastBtnState = HIGH;
      bool currentBtnState = digitalRead(PIN_HORN_BTN);
      if (currentBtnState == LOW) {
        if (botState.insideGeofence && botState.hornBlocked) {
          if (lastBtnState == HIGH) triggerBuzzerPattern(BZ_BLOCKED_HORN);
        } else {
          digitalWrite(PIN_BUZZER, HIGH);
        }
      } else if (buzzerState == BZ_IDLE) {
        digitalWrite(PIN_BUZZER, LOW);
      }
      lastBtnState = currentBtnState;
      break;
    }
  }
}

// =========================================================================================
// 8. SENSOR ACQUISITION & GEOFENCE CALCULATIONS
// =========================================================================================
long readUltrasonicDistanceCm() {
  digitalWrite(PIN_US_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_US_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_US_TRIG, LOW);

  unsigned long durationUs = pulseIn(PIN_US_ECHO, HIGH, US_TIMEOUT_US);
  if (durationUs == 0) return 300;
  long cm = (long)((durationUs * speedOfSoundCmPerUs) * 0.5f);
  return constrain(cm, 2, 300);
}

void evaluateGeofence() {
  bool fixValid = gps.location.isValid() && (gps.location.age() < 2500) && (gps.satellites.value() >= 4);
  botState.gpsFix = fixValid;
  if (gps.satellites.isValid()) botState.satellites = gps.satellites.value();
  if (gps.hdop.isValid()) botState.hdop = gps.hdop.hdop();
  if (gps.altitude.isValid()) botState.altitudeM = gps.altitude.meters();
  if (gps.speed.isValid()) botState.speedKmh = gps.speed.kmph();

  if (!fixValid) return;

  botState.latitude = gps.location.lat();
  botState.longitude = gps.location.lng();

  bool previouslyInside = botState.insideGeofence;
  bool isNowInside = false;
  double minDistance = 999999.0;
  const char* currentZone = "OPEN_FIELD";
  bool quietRestricted = false;
  int activeSpeedLimitPWM = 255;

  for (int i = 0; i < numGeofenceZones; i++) {
    double distanceM = TinyGPSPlus::distanceBetween(botState.latitude, botState.longitude, geofenceZones[i].lat, geofenceZones[i].lon);
    if (distanceM < minDistance) {
      minDistance = distanceM;
      currentZone = geofenceZones[i].name;
    }

    double effectiveRadius = previouslyInside ? (geofenceZones[i].radiusMeters + 1.5f) : geofenceZones[i].radiusMeters;
    if (distanceM <= effectiveRadius) {
      isNowInside = true;
      if (geofenceZones[i].isQuietZone) quietRestricted = true;
      if (geofenceZones[i].isRestricted && geofenceZones[i].speedLimitPWM < activeSpeedLimitPWM) {
        activeSpeedLimitPWM = geofenceZones[i].speedLimitPWM;
      }
    }
  }

  botState.insideGeofence = isNowInside;
  botState.distanceToNearestZone = minDistance;
  strncpy(botState.activeZoneName, isNowInside ? currentZone : "OPEN_FIELD", sizeof(botState.activeZoneName) - 1);
  botState.hornBlocked = quietRestricted;

  if (isNowInside && botState.currentPwm > activeSpeedLimitPWM) {
    executeDrive(currentCommand, activeSpeedLimitPWM);
  }

  if (isNowInside && !previouslyInside) {
    triggerBuzzerPattern(BZ_ENTRY);
  } else if (!isNowInside && previouslyInside) {
    triggerBuzzerPattern(BZ_EXIT);
  }
}

void readBattery() {
  static float filteredAdc = 0.0f;
  static bool init = false;
  int raw = analogRead(PIN_BATTERY_ADC);
  filteredAdc = init ? ((0.75f * filteredAdc) + (0.25f * (float)raw)) : (float)raw;
  init = true;

  float pinVoltage = (filteredAdc / ADC_MAX_VALUE) * ADC_REF_VOLTAGE;
  float battVoltage = pinVoltage * ((BATTERY_R1 + BATTERY_R2) / BATTERY_R2);
  if (battVoltage < 4.0f) battVoltage = 12.2f;

  botState.batteryVoltageV = battVoltage;
  float pct = ((battVoltage - BATT_V_MIN) / (BATT_V_MAX - BATT_V_MIN)) * 100.0f;
  botState.batteryPercent = constrain((int)pct, 0, 100);
}

void readSensors() {
  botState.ultrasonicDistanceCm = readUltrasonicDistanceCm();
  botState.isObstacleDetected = (botState.ultrasonicDistanceCm < SAFE_DISTANCE_CM);

  static uint8_t lSamples = 0xFF, rSamples = 0xFF;
  lSamples = (lSamples << 1) | digitalRead(PIN_IR_LEFT);
  rSamples = (rSamples << 1) | digitalRead(PIN_IR_RIGHT);
  botState.irFrontLeft = ((lSamples & 0x07) == 0x00);
  botState.irFrontRight = ((rSamples & 0x07) == 0x00);

  if (activeControlMode == MODE_AUTOMATIC) {
    if (botState.isObstacleDetected) {
      if (currentCommand == CMD_FORWARD || currentCommand == CMD_FORWARD_LEFT || currentCommand == CMD_FORWARD_RIGHT) {
        stopMotors();
        botState.stopReason = "ULTRASONIC_OBSTACLE";
        triggerBuzzerPattern(BZ_COLLISION_ALERT);
      }
    } else if (botState.irFrontLeft || botState.irFrontRight) {
      if (currentCommand == CMD_FORWARD || currentCommand == CMD_FORWARD_LEFT || currentCommand == CMD_FORWARD_RIGHT) {
        stopMotors();
        botState.stopReason = "IR_PROXIMITY_TRIPPED";
      }
    } else if (buzzerState == BZ_COLLISION_ALERT) {
      buzzerState = BZ_IDLE;
    }
  }

  static unsigned long lastDht = 0;
  unsigned long now = millis();
  if (now - lastDht >= 2500) {
    lastDht = now;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t)) {
      botState.temperatureC = t;
      speedOfSoundCmPerUs = (331.3f + (0.606f * t)) * 0.0001f;
    }
    if (!isnan(h)) botState.humidityPct = h;
  }
}

// =========================================================================================
// 9. HTTP REST WEB SERVER HANDLERS
// =========================================================================================
void handleCors() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, X-Device-Token, Authorization");
}

bool validateAuth() {
  if (strlen(DEVICE_AUTH_TOKEN) == 0) return true;
  if (server.hasHeader("X-Device-Token") && server.header("X-Device-Token") == DEVICE_AUTH_TOKEN) return true;
  if (server.hasArg("token") && server.arg("token") == DEVICE_AUTH_TOKEN) return true;
  handleCors();
  server.send(401, "application/json", "{\"error\":\"Unauthorized\"}");
  return false;
}

void handleStatus() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  char json[1024];
  serializeTelemetryJson(json, sizeof(json), botState, currentCommand, true);
  server.send(200, "application/json", json);
}

void handleControl() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  if (!validateAuth()) return;

  String cmdStr = server.hasArg("cmd") ? server.arg("cmd") : "";
  if (cmdStr.length() == 0 && server.hasArg("plain")) {
    String body = server.arg("plain");
    int idx = body.indexOf("\"cmd\":");
    if (idx != -1) {
      int q1 = body.indexOf('"', idx + 6);
      int q2 = body.indexOf('"', q1 + 1);
      if (q1 != -1 && q2 != -1) cmdStr = body.substring(q1 + 1, q2);
    }
  }
  cmdStr.toUpperCase();

  int targetPwm = server.hasArg("pwm") ? constrain(server.arg("pwm").toInt(), 0, 255) : botState.userPwmTarget;
  DriveCommand targetCmd = CMD_STOP;
  if (cmdStr == "FORWARD" || cmdStr == "F" || cmdStr == "U") targetCmd = CMD_FORWARD;
  else if (cmdStr == "BACKWARD" || cmdStr == "B" || cmdStr == "D") targetCmd = CMD_BACKWARD;
  else if (cmdStr == "LEFT" || cmdStr == "L") targetCmd = CMD_LEFT;
  else if (cmdStr == "RIGHT" || cmdStr == "R") targetCmd = CMD_RIGHT;
  else if (cmdStr == "PIVOT_LEFT") targetCmd = CMD_PIVOT_LEFT;
  else if (cmdStr == "PIVOT_RIGHT") targetCmd = CMD_PIVOT_RIGHT;
  else if (cmdStr == "FORWARD_LEFT" || cmdStr == "G") targetCmd = CMD_FORWARD_LEFT;
  else if (cmdStr == "FORWARD_RIGHT" || cmdStr == "H") targetCmd = CMD_FORWARD_RIGHT;
  else if (cmdStr == "BACKWARD_LEFT" || cmdStr == "I") targetCmd = CMD_BACKWARD_LEFT;
  else if (cmdStr == "BACKWARD_RIGHT" || cmdStr == "J") targetCmd = CMD_BACKWARD_RIGHT;

  if (targetCmd != CMD_STOP) {
    botState.emergencyStopped = false;
    botState.stopReason = "NONE";
  }
  executeDrive(targetCmd, targetPwm);
  botState.lastCommandTimestampMs = millis();

  char res[128];
  snprintf(res, sizeof(res), "{\"status\":\"ok\",\"cmd\":\"%s\",\"pwm\":%d}", cmdStr.c_str(), botState.currentPwm);
  server.send(200, "application/json", res);
}

void handleControlMode() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  if (!validateAuth()) return;

  String modeStr = server.hasArg("mode") ? server.arg("mode") : "";
  if (modeStr.length() == 0 && server.hasArg("plain")) {
    if (server.arg("plain").indexOf("\"AUTOMATIC\"") != -1) modeStr = "AUTOMATIC";
    else if (server.arg("plain").indexOf("\"MANUAL\"") != -1) modeStr = "MANUAL";
  }
  modeStr.toUpperCase();

  activeControlMode = (modeStr == "AUTOMATIC") ? MODE_AUTOMATIC : MODE_MANUAL;
  stopMotors();

  char res[128];
  snprintf(res, sizeof(res), "{\"status\":\"ok\",\"mode\":\"%s\"}", activeControlMode == MODE_AUTOMATIC ? "AUTOMATIC" : "MANUAL");
  server.send(200, "application/json", res);
}

void handleHorn() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  if (!validateAuth()) return;
  soundHorn();
  server.send(200, "application/json", "{\"status\":\"ok\",\"action\":\"horn_beeped\"}");
}

void handleLight() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  if (!validateAuth()) return;

  String state = server.hasArg("state") ? server.arg("state") : "toggle";
  if (server.hasArg("activate")) state = (server.arg("activate") == "true" || server.arg("activate") == "1") ? "on" : "off";

  if (state == "on") setHeadlight(true);
  else if (state == "off") setHeadlight(false);
  else setHeadlight(!botState.lightActive);

  char res[64];
  snprintf(res, sizeof(res), "{\"status\":\"ok\",\"light\":%s}", botState.lightActive ? "true" : "false");
  server.send(200, "application/json", res);
}

void handleHealth() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  char res[256];
  snprintf(res, sizeof(res),
    "{\"status\":\"ok\",\"botId\":\"%s\",\"uptimeSec\":%lu,\"freeHeapBytes\":%u,\"rssiDbm\":%d,\"firmware\":\"%s\"}",
    BOT_ID, millis() / 1000, ESP.getFreeHeap(), WiFi.RSSI(), FIRMWARE_VERSION);
  server.send(200, "application/json", res);
}

void handleGeofenceSync() {
  handleCors();
  if (server.method() == HTTP_OPTIONS) { server.send(204); return; }
  if (!validateAuth() || !server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"Missing payload\"}");
    return;
  }
  String payload = server.arg("plain");
  if (parseAndApplyGeofenceJson(payload.c_str(), payload.length())) {
    char res[128];
    snprintf(res, sizeof(res), "{\"status\":\"synchronized\",\"zonesConfigured\":%d,\"version\":%u}", numGeofenceZones, geofenceConfigVersion);
    server.send(200, "application/json", res);
  } else {
    server.send(400, "application/json", "{\"error\":\"Invalid geofence payload\"}");
  }
}

// =========================================================================================
// 10. DUAL-CORE FREERTOS TELEMETRY WORKER (Core 0)
// =========================================================================================
void telemetryWorkerTask(void* pvParameters) {
  HTTPClient http;
  char urlBuf[128];
  snprintf(urlBuf, sizeof(urlBuf), "%s/telemetry", GATEWAY_URL);

  while (true) {
    vTaskDelay(pdMS_TO_TICKS(1000));
    if (currentWifiState != WIFI_STATE_CONNECTED || WiFi.status() != WL_CONNECTED) continue;

    VehicleStatus snapshot;
    DriveCommand cmdCopy;
    portENTER_CRITICAL(&stateSpinlock);
    snapshot = botState;
    cmdCopy = currentCommand;
    portEXIT_CRITICAL(&stateSpinlock);

    char json[1024];
    serializeTelemetryJson(json, sizeof(json), snapshot, cmdCopy, false);

    http.begin(urlBuf);
    http.setTimeout(1200);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", "reckonbot-secret-key-2026");
    http.POST((uint8_t*)json, strlen(json));
    http.end();
  }
}

// =========================================================================================
// 11. SETUP INITIALIZATION
// =========================================================================================
void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0); // Brownout suppressor
  setCpuFrequencyMhz(160); // 160MHz dynamic power scaling

  Serial.begin(115200);
  gpsSerial.begin(9600, SERIAL_8N1, PIN_GPS_RX, PIN_GPS_TX);

  pinMode(PIN_MOTOR_IN1, OUTPUT);
  pinMode(PIN_MOTOR_IN2, OUTPUT);
  pinMode(PIN_MOTOR_IN3, OUTPUT);
  pinMode(PIN_MOTOR_IN4, OUTPUT);
  pinMode(PIN_MOTOR_ENA, OUTPUT);
  pinMode(PIN_MOTOR_ENB, OUTPUT);
  pinMode(PIN_US_TRIG, OUTPUT);
  pinMode(PIN_US_ECHO, INPUT);
  pinMode(PIN_IR_LEFT, INPUT_PULLUP);
  pinMode(PIN_IR_RIGHT, INPUT_PULLUP);
  pinMode(PIN_HORN_BTN, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LIGHT, OUTPUT);
  pinMode(PIN_BATTERY_ADC, INPUT);

  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_LIGHT, LOW);

  // LEDC PWM Configuration for ENA (GPIO 32) and ENB (GPIO 14)
#if defined(ESP_ARDUINO_VERSION) && (ESP_ARDUINO_VERSION >= ESP_ARDUINO_VERSION_VAL(3, 0, 0))
  ledcAttach(PIN_MOTOR_ENA, PWM_FREQ, PWM_RES);
  ledcAttach(PIN_MOTOR_ENB, PWM_FREQ, PWM_RES);
#else
  ledcSetup(LEDC_CH_LEFT, PWM_FREQ, PWM_RES);
  ledcSetup(LEDC_CH_RIGHT, PWM_FREQ, PWM_RES);
  ledcAttachPin(PIN_MOTOR_ENA, LEDC_CH_LEFT);
  ledcAttachPin(PIN_MOTOR_ENB, LEDC_CH_RIGHT);
#endif
  stopMotors();

  dht.begin();

  // Initialize Bluetooth Classic SPP for SriTu Hobby Car Controller App
  SerialBT.register_callback(onBluetoothEvent);
  SerialBT.setPin("1234", 4);
  SerialBT.enableSSP();
  SerialBT.begin(BT_DEVICE_NAME);

  loadGeofenceFromNVS();

  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.setSleep(true);
  WiFi.setTxPower(WIFI_POWER_11dBm);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  currentWifiState = WIFI_STATE_CONNECTING;

  unsigned long startWifi = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startWifi < 3500) delay(100);
  if (WiFi.status() == WL_CONNECTED) {
    currentWifiState = WIFI_STATE_CONNECTED;
    syncGeofenceFromBackend();
  } else {
    currentWifiState = WIFI_STATE_FAILED;
    WiFi.mode(WIFI_OFF);
  }

  ArduinoOTA.setHostname("reckonbot-drive-mcu");
  ArduinoOTA.onStart([]() { stopMotors(); });
  ArduinoOTA.begin();

  server.on("/control", handleControl);
  server.on("/control/mode", handleControlMode);
  server.on("/status", handleStatus);
  server.on("/horn", handleHorn);
  server.on("/light", handleLight);
  server.on("/health", handleHealth);
  server.on("/geofence/sync", handleGeofenceSync);

  const char* headerKeys[] = { "X-Device-Token", "Authorization" };
  server.collectHeaders(headerKeys, sizeof(headerKeys) / sizeof(headerKeys[0]));
  server.begin();

  xTaskCreatePinnedToCore(telemetryWorkerTask, "TelemetryWorker", 4096, NULL, 1, &telemetryTaskHandle, 0);

  Serial.printf("\n[✓] ReckonBot %s Ready | SriTu Hobby BT: '%s' | Free Heap: %u bytes\n", 
    FIRMWARE_VERSION, BT_DEVICE_NAME, ESP.getFreeHeap());
}

// =========================================================================================
// 12. REAL-TIME LOOP (Core 1)
// =========================================================================================
void loop() {
  unsigned long now = millis();

  // 1. Process SriTu Hobby Bluetooth Controller Commands
  bluetoothControl();

  // 2. Dead-Man Safety Watchdog
  if (currentCommand != CMD_STOP && !botState.emergencyStopped) {
    if (now - botState.lastCommandTimestampMs > CMD_TIMEOUT_MS) {
      stopMotors();
      botState.stopReason = "DEADMAN_COMMAND_TIMEOUT";
    }
  }

  // 3. Ingest GPS Stream & Evaluate Geofence Event-Driven
  while (gpsSerial.available() > 0) {
    if (gps.encode(gpsSerial.read()) && gps.location.isUpdated()) {
      evaluateGeofence();
    }
  }

  // 4. Proximity & Collision Sensor Loop (Every 50ms)
  if (now - botState.lastSensorTickMs >= 50) {
    botState.lastSensorTickMs = now;
    readSensors();
  }

  // 5. Geofence Fallback Evaluation (Every 1000ms)
  if (now - botState.lastGpsTickMs >= 1000) {
    botState.lastGpsTickMs = now;
    if (!gps.location.isUpdated()) evaluateGeofence();
  }

  // 6. Battery ADC Health Sampling (Every 2000ms)
  if (now - botState.lastBatteryTickMs >= 2000) {
    botState.lastBatteryTickMs = now;
    readBattery();
  }

  // 7. Controlled Wi-Fi State Machine (Checks every 20000ms)
  if (now - botState.lastWifiCheckMs >= 20000) {
    botState.lastWifiCheckMs = now;
    if (currentWifiState != WIFI_STATE_CONNECTED) {
      if (WiFi.status() != WL_CONNECTED) {
        currentWifiState = WIFI_STATE_RECONNECTING;
        WiFi.mode(WIFI_STA);
        WiFi.setTxPower(WIFI_POWER_11dBm);
        WiFi.begin(WIFI_SSID, WIFI_PASS);
      } else {
        currentWifiState = WIFI_STATE_CONNECTED;
      }
    } else if (WiFi.status() != WL_CONNECTED) {
      currentWifiState = WIFI_STATE_DISCONNECTED;
      WiFi.mode(WIFI_OFF);
    }
  }

  // 8. Acoustic Engine & Network Request Handling
  updateBuzzer();
  ArduinoOTA.handle();
  server.handleClient();
}
