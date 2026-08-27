/**
 * =========================================================================================
 * 📹 ReckonBot V2X — Dedicated ESP32-CAM Vision & Streaming Node Firmware
 * =========================================================================================
 * Hardware Target: AI Thinker ESP32-CAM (OV2640 Sensor + 4MB PSRAM)
 * Role:
 *   - Dedicated VGA (640x480) Image Acquisition into 4MB PSRAM DMA Framebuffers
 *   - Web Server on TCP Port 80 (Embedded Live Stream Viewer UI)
 *   - Low-Latency Multipart MJPEG Video Streaming on TCP Port 81 (/stream)
 *   - Frame Snapshot Endpoint (/capture) for AI Inference & Telemetry
 *   - Flash Light / Illuminator Control (/flash?state=1 / state=0)
 * =========================================================================================
 */

#include <WiFi.h>
#include <esp_camera.h>
#include <esp_http_server.h>

// =========================================================================================
// 1. NETWORK CONFIGURATION
// =========================================================================================
const char* WIFI_SSID = "Mekesh";
const char* WIFI_PASS = "12345678";

// =========================================================================================
// 2. AI THINKER ESP32-CAM PIN DEFINITIONS (OV2640 Sensor)
// =========================================================================================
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

#define LED_FLASH_PIN      4  // Onboard High-Brightness White Flash LED

// MJPEG Stream Boundaries
#define PART_BOUNDARY "123456789000000000000987654321"
static const char* _STREAM_CONTENT_TYPE = "multipart/x-mixed-replace;boundary=" PART_BOUNDARY;
static const char* _STREAM_BOUNDARY = "\r\n--" PART_BOUNDARY "\r\n";
static const char* _STREAM_PART = "Content-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n";

httpd_handle_t camera_httpd = NULL;
httpd_handle_t stream_httpd = NULL;

// =========================================================================================
// 3. MJPEG STREAM HANDLER (TCP Port 81 /stream)
// =========================================================================================
static esp_err_t stream_handler(httpd_req_t *req) {
  camera_fb_t *fb = NULL;
  esp_err_t res = ESP_OK;
  size_t _jpg_buf_len = 0;
  uint8_t *_jpg_buf = NULL;
  char part_buf[64];

  // Set HTTP response headers for multipart video streaming
  res = httpd_resp_set_type(req, _STREAM_CONTENT_TYPE);
  if (res != ESP_OK) return res;

  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  httpd_resp_set_hdr(req, "Cache-Control", "no-cache, no-store, must-revalidate");
  httpd_resp_set_hdr(req, "Pragma", "no-cache");

  Serial.println("[STREAM] Client connected");

  while (true) {
    fb = esp_camera_fb_get();
    if (!fb) {
      Serial.println("[!] Camera capture failed");
      res = ESP_FAIL;
    } else {
      _jpg_buf_len = fb->len;
      _jpg_buf = fb->buf;
    }

    if (res == ESP_OK) {
      res = httpd_resp_send_chunk(req, _STREAM_BOUNDARY, strlen(_STREAM_BOUNDARY));
    }
    if (res == ESP_OK) {
      size_t hlen = snprintf(part_buf, 64, _STREAM_PART, _jpg_buf_len);
      res = httpd_resp_send_chunk(req, part_buf, hlen);
    }
    if (res == ESP_OK) {
      res = httpd_resp_send_chunk(req, (const char *)_jpg_buf, _jpg_buf_len);
    }

    if (fb) {
      esp_camera_fb_return(fb);
      fb = NULL;
      _jpg_buf = NULL;
    }

    // Break loop immediately if client disconnects or send fails
    if (res != ESP_OK) {
      break;
    }
  }

  Serial.println("[STREAM] Client disconnected");
  return res;
}

// =========================================================================================
// 4. PORT 80 INDEX PAGE HANDLER (HTML Live View)
// =========================================================================================
static esp_err_t index_handler(httpd_req_t *req) {
  String ipStr = WiFi.localIP().toString();
  String html = "<!DOCTYPE html><html><head><meta charset='utf-8'>"
                "<meta name='viewport' content='width=device-width, initial-scale=1'>"
                "<title>ESP32-CAM Live Stream</title>"
                "<style>"
                "body{margin:0;background:#0a0e1a;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:20px;box-sizing:border-box;}"
                ".card{background:#111827;border:1px solid #1f2937;border-radius:16px;padding:24px;max-width:720px;width:100%;box-shadow:0 20px 25px -5px rgba(0,0,0,0.5);text-align:center;}"
                "h1{margin-top:0;font-size:20px;color:#38bdf8;letter-spacing:1px;}"
                ".stream-container{position:relative;width:100%;border-radius:12px;overflow:hidden;background:#000;border:1px solid #374151;margin:16px 0;}"
                "img{width:100%;height:auto;display:block;}"
                ".info{font-family:monospace;font-size:12px;color:#94a3b8;background:#1e293b;padding:10px 14px;border-radius:8px;word-break:break-all;display:inline-block;}"
                ".btn{display:inline-block;margin-top:12px;padding:8px 16px;background:#0284c7;color:#fff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;}"
                ".btn:hover{background:#0369a1;}"
                "</style></head><body>"
                "<div class='card'>"
                "<h1>📷 RECKONBOT ESP32-CAM VISION FEED</h1>"
                "<div class='stream-container'>"
                "<img src='http://" + ipStr + ":81/stream' alt='Live Stream'>"
                "</div>"
                "<p class='info'>Stream Endpoint: http://" + ipStr + ":81/stream</p><br>"
                "<a class='btn' href='http://" + ipStr + ":81/stream' target='_blank'>Open Direct Stream</a>"
                "</div></body></html>";

  httpd_resp_set_type(req, "text/html");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  return httpd_resp_send(req, html.c_str(), html.length());
}

// =========================================================================================
// 5. SINGLE SNAPSHOT CAPTURE HANDLER (/capture)
// =========================================================================================
static esp_err_t capture_handler(httpd_req_t *req) {
  camera_fb_t *fb = NULL;
  esp_err_t res = ESP_OK;

  fb = esp_camera_fb_get();
  if (!fb) {
    Serial.println("[!] Camera snapshot capture failed");
    httpd_resp_send_500(req);
    return ESP_FAIL;
  }

  httpd_resp_set_type(req, "image/jpeg");
  httpd_resp_set_hdr(req, "Content-Disposition", "inline; filename=capture.jpg");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");

  res = httpd_resp_send(req, (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);
  return res;
}

// =========================================================================================
// 6. FLASH LIGHT CONTROL HANDLER (/flash?state=1 / state=0)
// =========================================================================================
static esp_err_t flash_handler(httpd_req_t *req) {
  char buf[32];
  if (httpd_req_get_url_query_str(req, buf, sizeof(buf)) == ESP_OK) {
    char param[16];
    if (httpd_query_key_value(buf, "state", param, sizeof(param)) == ESP_OK) {
      int state = atoi(param);
      digitalWrite(LED_FLASH_PIN, state ? HIGH : LOW);
      httpd_resp_set_type(req, "application/json");
      httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
      return httpd_resp_send(req, "{\"success\":true}", strlen("{\"success\":true}"));
    }
  }
  httpd_resp_send_404(req);
  return ESP_FAIL;
}

// =========================================================================================
// 7. START CAMERA WEB SERVERS (PORT 80 & PORT 81)
// =========================================================================================
void startCameraServer() {
  // Main Web Server (Port 80)
  httpd_config_t config80 = HTTPD_DEFAULT_CONFIG();
  config80.server_port = 80;
  config80.stack_size = 8192;
  config80.lru_purge_enable = true;

  httpd_uri_t index_uri = {
    .uri      = "/",
    .method   = HTTP_GET,
    .handler  = index_handler,
    .user_ctx = NULL
  };

  if (httpd_start(&camera_httpd, &config80) == ESP_OK) {
    httpd_register_uri_handler(camera_httpd, &index_uri);
    Serial.println("[OK] Web server started on port 80");
  } else {
    Serial.println("[!] Failed starting Web server on port 80");
  }

  // MJPEG Streaming Server (Port 81)
  httpd_config_t config81 = HTTPD_DEFAULT_CONFIG();
  config81.server_port = 81;
  config81.ctrl_port = 32769;
  config81.stack_size = 10240;
  config81.lru_purge_enable = true;
  config81.max_open_sockets = 4;

  httpd_uri_t stream_uri = {
    .uri       = "/stream",
    .method    = HTTP_GET,
    .handler   = stream_handler,
    .user_ctx  = NULL
  };

  httpd_uri_t capture_uri = {
    .uri       = "/capture",
    .method    = HTTP_GET,
    .handler   = capture_handler,
    .user_ctx  = NULL
  };

  httpd_uri_t flash_uri = {
    .uri       = "/flash",
    .method    = HTTP_GET,
    .handler   = flash_handler,
    .user_ctx  = NULL
  };

  if (httpd_start(&stream_httpd, &config81) == ESP_OK) {
    httpd_register_uri_handler(stream_httpd, &stream_uri);
    httpd_register_uri_handler(stream_httpd, &capture_uri);
    httpd_register_uri_handler(stream_httpd, &flash_uri);
    Serial.println("[OK] MJPEG stream server started on port 81");
    Serial.print("[OK] Stream URL: http://");
    Serial.print(WiFi.localIP());
    Serial.println(":81/stream");
  } else {
    Serial.println("[!] Failed starting MJPEG stream server on port 81");
  }
}

// =========================================================================================
// 8. SETUP & INITIALIZATION
// =========================================================================================
void setup() {
  Serial.begin(115200);
  pinMode(LED_FLASH_PIN, OUTPUT);
  digitalWrite(LED_FLASH_PIN, LOW);

  // Connect to Wi-Fi
  Serial.print("Connecting ESP32-CAM to Wi-Fi: ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("[OK] Wi-Fi connected");
  Serial.print("[OK] IP address: ");
  Serial.println(WiFi.localIP());

  // OV2640 Driver Configuration for AI Thinker ESP32-CAM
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

  // PSRAM Buffer Allocation
  if (psramFound()) {
    config.frame_size   = FRAMESIZE_VGA;  // 640x480 Resolution
    config.jpeg_quality = 12;             // High clarity (10-63)
    config.fb_count     = 2;              // Double buffering for smooth FPS
    config.grab_mode    = CAMERA_GRAB_LATEST;
    Serial.println("[OK] PSRAM detected (4MB). Allocated VGA double buffer.");
  } else {
    config.frame_size   = FRAMESIZE_QVGA; // 320x240 Fallback if no PSRAM
    config.jpeg_quality = 15;
    config.fb_count     = 1;
    Serial.println("[!] Warning: PSRAM not found. Falling back to QVGA single buffer.");
  }

  // Initialize Camera
  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("[!] Camera init failed with error 0x%x\n", err);
    return;
  }
  Serial.println("[OK] Camera initialized");

  // Adjust Sensor Properties
  sensor_t *s = esp_camera_sensor_get();
  if (s) {
    s->set_brightness(s, 1);     // -2 to 2
    s->set_contrast(s, 1);       // -2 to 2
    s->set_saturation(s, 0);     // -2 to 2
    s->set_whitebal(s, 1);       // Auto White Balance enable
  }

  // Start Web & Streaming Servers
  startCameraServer();
}

// =========================================================================================
// 9. MAIN LOOP (HTTPD server tasks execute asynchronously in FreeRTOS)
// =========================================================================================
void loop() {
  delay(1000);
}

