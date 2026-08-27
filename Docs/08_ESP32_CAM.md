# 08. ESP32-CAM Vision Node

## 1. Executive Summary

This document specifies the technical architecture, camera driver configuration, memory allocation strategy, and network streaming protocol for the dedicated **ESP32-CAM (AI Thinker)** vision node of the **ReckonBot V2X** platform.

To eliminate processing bottlenecks on the master drive controller, all video acquisition is offloaded to this dedicated node. The module captures frames via an OmniVision OV2640 sensor into 4MB external PSRAM and streams standard VGA (640×480) Motion-JPEG (MJPEG) over 2.4 GHz Wi-Fi on port 81.

---

## 2. Hardware Specification & Pin Mapping

| Parameter | Specification | Functional Significance |
| :--- | :--- | :--- |
| **Module** | AI Thinker ESP32-CAM | Dual-core ESP32-S module with onboard PCB antenna |
| **Image Sensor** | OmniVision OV2640 2MP | 8-bit parallel DVP sensor interface |
| **External Memory** | 4MB Pseudo-Static RAM (PSRAM) | Essential for multi-frame DMA buffering without SRAM exhaustion |
| **Operating Voltage** | 5.0V DC Rail | Supplied from L298N 5V regulator output pin |
| **Current Consumption** | 180 mA idle, up to 310 mA streaming | Requires stable, low-noise power supply rail |
| **Network Interface** | 802.11 b/g/n (2.4 GHz) | Independent Wi-Fi connection with static/DHCP IP assignment |
| **Streaming Port** | TCP Port 81 (`/stream`) | Dedicated HTTP endpoint yielding multipart MJPEG chunks |

### AI Thinker Camera Pin Definitions:
```cpp
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27

#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22
```

---

## 3. Camera Driver Initialization & Configuration

```cpp
#include "esp_camera.h"

void initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer   = LEDC_TIMER_0;
  config.pin_d0       = Y2_GPIO_NUM;
  config.pin_d1       = Y3_GPIO_NUM;
  config.pin_d2       = Y4_GPIO_NUM;
  config.pin_d3       = Y5_GPIO_NUM;
  config.pin_d4       = Y6_GPIO_NUM;
  config.pin_d5       = Y7_GPIO_NUM;
  config.pin_d6       = Y8_GPIO_NUM;
  config.pin_d7       = Y9_GPIO_NUM;
  config.pin_xclk     = XCLK_GPIO_NUM;
  config.pin_pclk     = PCLK_GPIO_NUM;
  config.pin_vsync    = VSYNC_GPIO_NUM;
  config.pin_href     = HREF_GPIO_NUM;
  config.pin_sscb_sda = SIOD_GPIO_NUM;
  config.pin_sscb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn     = PWDN_GPIO_NUM;
  config.pin_reset    = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size   = FRAMESIZE_VGA;  // 640x480 resolution
    config.jpeg_quality = 12;             // 10-63 (lower = higher quality)
    config.fb_count     = 2;              // Double buffering in PSRAM
  } else {
    config.frame_size   = FRAMESIZE_SVGA;
    config.jpeg_quality = 15;
    config.fb_count     = 1;
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Camera initialization failed with error 0x%x\n", err);
    return;
  }
}
```

---

## 4. HTTP MJPEG Streaming Architecture

```
┌───────────────────────┐          Raw MJPEG Stream          ┌───────────────────────┐
│ ESP32-CAM (Port 81)   │ ─────────────────────────────────► │ Flask / Express Proxy │
│ http://<cam-ip>:81    │    (Direct-to-PSRAM VGA 640x480)   │ (/api/bot1/stream)    │
└───────────────────────┘                                    └───────────┬───────────┘
                                                                         │
                                                                 Proxy-Routed Feed
                                                                         │
                                                                         ▼
                                                             ┌───────────────────────┐
                                                             │ React Dashboard UI    │
                                                             │ & YOLOv8 AI Service   │
                                                             └───────────────────────┘
```

### Stream HTTP Headers:
- `Content-Type: multipart/x-mixed-replace; boundary=123456789000000000000987654321`
- `Access-Control-Allow-Origin: *`

---

## 5. Thermal & Power Considerations

1. **Power Decoupling**: A 100 µF capacitor across the 5V power terminal buffers against current spikes when the camera Wi-Fi and sensor burst active.
2. **Thermal Dissipation**: Operating the OV2640 at VGA resolution (`640×480`) with quality level `12` minimizes core temperatures, preventing brownouts and thermal frame throttling during extended runs.

---

## 6. Related Documentation

- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Power rail wiring.
- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — AI vision pipeline using ESP32-CAM feed.
- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Stream proxy implementation.
- [28_Deployment.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/28_Deployment.md) — Flashing instructions for AI Thinker module.
