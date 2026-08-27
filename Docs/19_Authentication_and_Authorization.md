# 19. Authentication and Authorization

## 1. Executive Summary

This document specifies the authentication mechanisms, Role-Based Access Control (RBAC) policies, device API key validations, JSON Web Token (JWT) lifecycles, and session management frameworks for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Authentication & Security Domains

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Authentication Domains                          │
├───────────────────┬───────────────────┬────────────────────────────────┤
│ Domain            │ Authentication Type│ Scope & Privileges             │
├───────────────────┼───────────────────┼────────────────────────────────┤
│ 1. Device Ingest  │ Pre-Shared API Key│ Ingest telemetry from ESP32    │
│ 2. Web Operator   │ JWT Bearer Token  │ Drive control, live stream, horn│
│ 3. Administrator  │ JWT + Admin Role  │ Geofence creation & user mgmt  │
└───────────────────┴───────────────────┴────────────────────────────────┘
```

---

## 3. Device Pre-Shared Key (PSK) Validation

The master microcontroller includes a pre-shared API key in its HTTP POST headers when transmitting telemetry to the backend gateway:

```http
POST /api/bot1/telemetry HTTP/1.1
Host: 192.168.1.100:5000
Content-Type: application/json
X-API-Key: reckonbot-secure-key-2026

{"bot_id": "bot1", "lat": 11.270545, ...}
```

```python
from functools import wraps
from flask import request, jsonify
import os

def require_device_key(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        api_key = request.headers.get('X-API-Key')
        expected_key = os.getenv('INGEST_API_KEY')
        if not expected_key or api_key != expected_key:
            return jsonify({"status": "error", "message": "Unauthorized device"}), 401
        return f(*args, **kwargs)
    return decorated
```

---

## 4. User Authentication & JWT Lifecycle

### 4.1 Token Structure
Operators authenticate via `POST /api/auth/login` receiving an HMAC-SHA256 signed JWT:

```json
{
  "header": { "alg": "HS256", "typ": "JWT" },
  "payload": {
    "sub": "user_12345",
    "username": "operator1",
    "role": "OPERATOR",
    "iat": 1771489200,
    "exp": 1771518000
  }
}
```

---

## 5. Role-Based Access Control (RBAC) Matrix

| Action / Endpoint | Anonymous | Operator Role | Admin Role |
| :--- | :---: | :---: | :---: |
| **View Live Stream (`/stream`)** | ❌ | ✅ | ✅ |
| **View Status Banner (`/status`)**| ❌ | ✅ | ✅ |
| **Teleoperate Vehicle (`/control`)**| ❌ | ✅ | ✅ |
| **Trigger Horn (`/horn`)** | ❌ | ✅ | ✅ |
| **Emergency Stop (`cmd=stop`)** | ✅ (Public Safety)| ✅ | ✅ |
| **Configure Geofences** | ❌ | ❌ | ✅ |
| **Manage Operator Accounts** | ❌ | ❌ | ✅ |

> [!NOTE]
> Emergency Stop (`cmd=stop`) endpoints are intentionally permitted without authentication friction to allow any authorized network client or safety service to immediately stop the vehicle in an emergency.

---

## 6. Related Documentation

- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — API endpoints.
- [18_Database_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/18_Database_Architecture.md) — User table schema.
- [20_Security.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/20_Security.md) — Threat model and overall security controls.
