# D.B.Agro — Complete REST API Specification

## Base URL

```
Production: https://api.dbagro.uz/v1
Staging:    https://api-staging.dbagro.uz/v1
Local:      http://localhost:3001/api/v1
```

## Authentication

All endpoints (except auth) require Bearer token:
```
Authorization: Bearer <jwt_access_token>
Accept-Language: uz | ru | en
```

## Common Response Format

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

## Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Localized error message",
    "details": [
      { "field": "email", "message": "Email is required" }
    ]
  }
}
```

---

## Module 1: Authentication (`/auth`)

| Method | Endpoint              | Auth | Description            |
|--------|-----------------------|------|------------------------|
| POST   | /auth/register        | No   | Register new user      |
| POST   | /auth/login           | No   | Login, get tokens      |
| POST   | /auth/refresh         | No   | Refresh access token   |
| POST   | /auth/logout          | Yes  | Revoke refresh token   |
| POST   | /auth/forgot-password | No   | Send reset email       |
| POST   | /auth/reset-password  | No   | Reset with token       |
| POST   | /auth/verify-email    | No   | Verify email address   |
| GET    | /auth/me              | Yes  | Get current user       |
| PATCH  | /auth/me              | Yes  | Update profile         |
| PATCH  | /auth/change-password | Yes  | Change password        |


### POST /auth/register
```json
// Request
{
  "email": "farmer@example.com",
  "password": "SecureP@ss123",
  "firstName": "Alisher",
  "lastName": "Karimov",
  "phone": "+998901234567",
  "locale": "uz",
  "regionId": "uuid",
  "districtId": "uuid"
}
// Response 201
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "farmer@example.com",
    "firstName": "Alisher",
    "lastName": "Karimov",
    "isEmailVerified": false
  }
}
```

### POST /auth/login
```json
// Request
{
  "email": "farmer@example.com",
  "password": "SecureP@ss123"
}
// Response 200
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": 900,
    "user": {
      "id": "uuid",
      "email": "farmer@example.com",
      "firstName": "Alisher",
      "lastName": "Karimov",
      "roles": ["FARM_OWNER"],
      "locale": "uz",
      "regionId": "uuid"
    }
  }
}
```

### POST /auth/refresh
```json
// Request
{ "refreshToken": "eyJ..." }
// Response 200
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": 900
  }
}
```

---

## Module 2: Users (`/users`)

| Method | Endpoint              | Roles          | Description             |
|--------|-----------------------|----------------|-------------------------|
| GET    | /users                | SA, RA         | List users (paginated)  |
| GET    | /users/:id            | SA, RA         | Get user by ID          |
| POST   | /users                | SA, RA         | Create user             |
| PATCH  | /users/:id            | SA, RA         | Update user             |
| DELETE | /users/:id            | SA             | Soft delete user        |
| POST   | /users/:id/roles      | SA             | Assign role to user     |
| DELETE | /users/:id/roles/:rid | SA             | Remove role from user   |
| GET    | /users/:id/activity   | SA, RA         | User activity/audit log |

### Query Parameters (GET /users)
```
?page=1&limit=20&search=karimov&role=FARM_OWNER&regionId=uuid&isActive=true&sort=createdAt:desc
```


---

## Module 3: Regions & Districts (`/regions`, `/districts`)

| Method | Endpoint                         | Roles     | Description             |
|--------|----------------------------------|-----------|-------------------------|
| GET    | /regions                         | All       | List all regions        |
| GET    | /regions/:id                     | All       | Get region details      |
| POST   | /regions                         | SA        | Create region           |
| PATCH  | /regions/:id                     | SA        | Update region           |
| GET    | /regions/:id/statistics          | SA, RA    | Region statistics       |
| GET    | /regions/:id/districts           | All       | Districts in region     |
| GET    | /districts                       | All       | List districts          |
| GET    | /districts/:id                   | All       | Get district details    |
| POST   | /districts                       | SA        | Create district         |
| PATCH  | /districts/:id                   | SA        | Update district         |
| GET    | /districts/:id/statistics        | SA, RA    | District statistics     |

### GET /regions/:id/statistics Response
```json
{
  "success": true,
  "data": {
    "regionId": "uuid",
    "totalFarms": 1250,
    "totalDevices": 3400,
    "activeDevices": 3150,
    "offlineDevices": 250,
    "totalFields": 5200,
    "totalAreaHa": 125000.50,
    "avgSoilMoisture": 38.5,
    "activeAlerts": 12,
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

---

## Module 4: Farms & Fields (`/farms`, `/fields`)

| Method | Endpoint                     | Roles        | Description           |
|--------|------------------------------|--------------|-----------------------|
| GET    | /farms                       | SA, RA, FO   | List farms            |
| GET    | /farms/:id                   | SA, RA, FO   | Get farm details      |
| POST   | /farms                       | SA, RA, FO   | Create farm           |
| PATCH  | /farms/:id                   | SA, RA, FO   | Update farm           |
| DELETE | /farms/:id                   | SA, RA       | Soft delete farm      |
| GET    | /farms/:id/devices           | SA, RA, FO   | Farm's devices        |
| GET    | /farms/:id/fields            | SA, RA, FO   | Farm's fields         |
| GET    | /farms/:id/recommendations   | SA, RA, FO,A | Farm recommendations  |
| GET    | /farms/:id/alerts            | SA, RA, FO   | Farm alerts           |
| GET    | /farms/:id/statistics        | SA, RA, FO   | Farm summary stats    |
| POST   | /fields                      | SA, RA, FO   | Create field          |
| GET    | /fields/:id                  | SA, RA, FO   | Get field details     |
| PATCH  | /fields/:id                  | SA, RA, FO   | Update field          |
| DELETE | /fields/:id                  | SA, RA       | Delete field          |

### POST /farms Request
```json
{
  "name": "Karimov Fermer Xo'jaligi",
  "districtId": "uuid",
  "totalAreaHa": 150.5,
  "address": "Toshkent viloyati, Chirchiq tumani",
  "latitude": 41.4691,
  "longitude": 69.5883,
  "farmType": "cotton",
  "waterSource": "canal",
  "soilType": "loam",
  "geojson": { "type": "Polygon", "coordinates": [...] }
}
```


---

## Module 5: IoT Devices (`/devices`)

| Method | Endpoint                        | Roles       | Description               |
|--------|---------------------------------|-------------|---------------------------|
| GET    | /devices                        | SA, RA, FO  | List devices (paginated)  |
| GET    | /devices/:id                    | SA, RA, FO  | Get device details        |
| POST   | /devices                        | SA, RA, FO  | Register new device       |
| PATCH  | /devices/:id                    | SA, RA, FO  | Update device             |
| DELETE | /devices/:id                    | SA, RA      | Decommission device       |
| POST   | /devices/:id/activate           | SA, RA      | Activate pending device   |
| POST   | /devices/:id/regenerate-key     | SA, RA      | Regenerate API key        |
| GET    | /devices/:id/sensors            | SA, RA, FO  | List device sensors       |
| GET    | /devices/:id/status             | SA, RA, FO  | Current device status     |
| GET    | /devices/:id/status-history     | SA, RA, FO  | Status history            |
| POST   | /devices/:id/command            | SA, RA      | Send command to device    |
| GET    | /devices/summary                | SA, RA      | Summary stats             |

### Query Parameters (GET /devices)
```
?page=1&limit=20&farmId=uuid&status=ACTIVE&protocol=MQTT&search=DEV-UZ&sort=createdAt:desc
```

### POST /devices Request
```json
{
  "deviceUid": "DEV-UZ-TA-0042",
  "farmId": "uuid",
  "fieldId": "uuid",
  "name": "Tashkent Station 42",
  "deviceType": "STATION",
  "protocol": "MQTT",
  "model": "AgriSense Pro 3000",
  "manufacturer": "AgriTech UZ",
  "latitude": 41.2995,
  "longitude": 69.2401,
  "sensors": [
    { "sensorType": "SOIL_MOISTURE", "name": "Soil Moisture 30cm", "unit": "%", "depthCm": 30, "minValue": 0, "maxValue": 100, "alertMin": 20, "alertMax": 80 },
    { "sensorType": "AIR_TEMPERATURE", "name": "Air Temperature", "unit": "°C", "minValue": -40, "maxValue": 60 },
    { "sensorType": "AIR_HUMIDITY", "name": "Air Humidity", "unit": "%", "minValue": 0, "maxValue": 100 },
    { "sensorType": "WIND_DIRECTION", "name": "Wind Direction", "unit": "°", "minValue": 0, "maxValue": 360 },
    { "sensorType": "GROUNDWATER_LEVEL", "name": "Groundwater Level", "unit": "m", "minValue": 0, "maxValue": 50 }
  ]
}
```

### POST /devices/:id/command Request
```json
{
  "command": "REBOOT",
  "parameters": {},
  "ttlSeconds": 300
}
```

---

## Module 6: Sensors & Readings (`/sensors`, `/readings`)

| Method | Endpoint                          | Roles        | Description              |
|--------|-----------------------------------|--------------|--------------------------|
| GET    | /sensors                          | SA, RA, FO   | List all sensors         |
| GET    | /sensors/:id                      | SA, RA, FO   | Get sensor details       |
| PATCH  | /sensors/:id                      | SA, RA, FO   | Update sensor config     |
| GET    | /sensors/:id/readings             | SA,RA,FO,A,R | Get sensor readings      |
| GET    | /sensors/:id/readings/latest      | SA,RA,FO,A   | Latest reading           |
| GET    | /sensors/:id/readings/aggregated  | SA,RA,FO,A,R | Aggregated data          |
| POST   | /readings/ingest                  | Device       | HTTP data ingestion      |
| POST   | /readings/batch                   | Device       | Batch upload             |

### Query Parameters (GET /sensors/:id/readings)
```
?from=2024-01-01T00:00:00Z&to=2024-01-15T23:59:59Z&interval=1h&page=1&limit=500
```

### GET /sensors/:id/readings/aggregated Response
```json
{
  "success": true,
  "data": {
    "sensorId": "uuid",
    "sensorType": "SOIL_MOISTURE",
    "unit": "%",
    "interval": "1h",
    "from": "2024-01-14T00:00:00Z",
    "to": "2024-01-15T00:00:00Z",
    "points": [
      { "time": "2024-01-14T00:00:00Z", "avg": 42.3, "min": 38.1, "max": 47.8, "count": 12 },
      { "time": "2024-01-14T01:00:00Z", "avg": 41.8, "min": 37.5, "max": 46.2, "count": 12 }
    ],
    "summary": {
      "avg": 42.1,
      "min": 35.2,
      "max": 52.1,
      "totalReadings": 288
    }
  }
}
```

### POST /readings/ingest (Device HTTP API)
```
Headers:
  X-Device-ID: DEV-UZ-TA-0042
  X-API-Key: <device_api_key>
  Content-Type: application/json

Body:
{
  "timestamp": "2024-01-15T10:30:00Z",
  "batteryLevel": 87,
  "signalQuality": -65,
  "sensors": {
    "SOIL_MOISTURE": 42.5,
    "AIR_TEMPERATURE": 28.3,
    "AIR_HUMIDITY": 65.1,
    "WIND_DIRECTION": 225,
    "GROUNDWATER_LEVEL": 2.4
  }
}
```


---

## Module 7: Alerts (`/alerts`)

| Method | Endpoint                  | Roles       | Description              |
|--------|---------------------------|-------------|--------------------------|
| GET    | /alerts                   | SA,RA,FO,A  | List alerts (paginated)  |
| GET    | /alerts/:id               | SA,RA,FO,A  | Get alert details        |
| PATCH  | /alerts/:id/acknowledge   | SA,RA,FO    | Acknowledge alert        |
| PATCH  | /alerts/:id/resolve       | SA,RA,FO    | Resolve alert            |
| GET    | /alerts/summary           | SA,RA       | Alert statistics         |
| POST   | /alerts/manual            | SA,RA,A     | Create manual alert      |

### Query Parameters (GET /alerts)
```
?page=1&limit=20&status=OPEN&priority=HIGH,CRITICAL&farmId=uuid&deviceId=uuid&from=2024-01-01&to=2024-01-15&sort=createdAt:desc
```

### GET /alerts/summary Response
```json
{
  "success": true,
  "data": {
    "total": 245,
    "byStatus": { "OPEN": 12, "ACKNOWLEDGED": 8, "RESOLVED": 225 },
    "byPriority": { "LOW": 5, "MEDIUM": 4, "HIGH": 2, "CRITICAL": 1 },
    "byTrigger": { "THRESHOLD": 8, "OFFLINE": 3, "BATTERY": 1 },
    "trend": {
      "today": 3,
      "yesterday": 5,
      "thisWeek": 15,
      "lastWeek": 22
    }
  }
}
```

---

## Module 8: Recommendations (`/recommendations`)

| Method | Endpoint                           | Roles     | Description                |
|--------|------------------------------------|-----------|----------------------------|
| GET    | /recommendations                   | SA,RA,FO,A| List recommendations       |
| GET    | /recommendations/:id               | SA,RA,FO,A| Get recommendation detail  |
| POST   | /recommendations                   | SA,RA,A   | Create recommendation      |
| PATCH  | /recommendations/:id               | SA,RA,A   | Update recommendation      |
| PATCH  | /recommendations/:id/acknowledge   | FO        | Acknowledge by farmer      |
| PATCH  | /recommendations/:id/dismiss       | FO        | Dismiss recommendation     |
| GET    | /recommendation-rules              | SA,RA,A   | List rules                 |
| POST   | /recommendation-rules              | SA,A      | Create rule                |
| PATCH  | /recommendation-rules/:id          | SA,A      | Update rule                |
| DELETE | /recommendation-rules/:id          | SA        | Delete rule                |

### POST /recommendations Request
```json
{
  "farmId": "uuid",
  "fieldId": "uuid",
  "type": "IRRIGATION",
  "priority": "HIGH",
  "titleUz": "Sug'orish zarur",
  "titleRu": "Необходим полив",
  "titleEn": "Irrigation needed",
  "bodyUz": "Tuproq namligi 20% dan past tushdi. 50mm suv berish tavsiya etiladi.",
  "bodyRu": "Влажность почвы упала ниже 20%. Рекомендуется подать 50мм воды.",
  "bodyEn": "Soil moisture dropped below 20%. Recommend applying 50mm of water.",
  "validUntil": "2024-01-16T18:00:00Z"
}
```

### POST /recommendation-rules Request
```json
{
  "nameUz": "Kam namlik ogohlantirish",
  "nameRu": "Предупреждение о низкой влажности",
  "nameEn": "Low moisture warning",
  "type": "IRRIGATION",
  "conditionJson": {
    "operator": "AND",
    "conditions": [
      { "sensor": "SOIL_MOISTURE", "op": "lt", "value": 25 },
      { "duration": "2h" }
    ]
  },
  "actionJson": {
    "priority": "HIGH",
    "template": "irrigation_needed",
    "notifyChannels": ["TELEGRAM", "PUSH"]
  },
  "appliesToCrops": ["cotton", "wheat"],
  "cooldownHours": 12
}
```


---

## Module 9: Reports (`/reports`)

| Method | Endpoint             | Roles       | Description              |
|--------|----------------------|-------------|--------------------------|
| GET    | /reports             | SA,RA,FO,A,R| List reports             |
| GET    | /reports/:id         | SA,RA,FO,A,R| Get report metadata      |
| POST   | /reports             | SA,RA,FO,A  | Generate new report      |
| GET    | /reports/:id/download| SA,RA,FO,A,R| Download report file     |
| DELETE | /reports/:id         | SA,RA       | Delete report            |

### POST /reports Request
```json
{
  "title": "Monthly Farm Report - January 2024",
  "type": "MONTHLY",
  "scopeType": "FARM",
  "scopeId": "uuid",
  "periodStart": "2024-01-01",
  "periodEnd": "2024-01-31",
  "format": "PDF",
  "parameters": {
    "includeSensorData": true,
    "includeAlerts": true,
    "includeRecommendations": true,
    "includeWeather": true,
    "language": "uz"
  }
}
```

---

## Module 10: Weather (`/weather`)

| Method | Endpoint                       | Roles       | Description                |
|--------|--------------------------------|-------------|----------------------------|
| GET    | /weather/current/:districtId   | All         | Current weather            |
| GET    | /weather/forecast/:districtId  | All         | 7-day forecast             |
| GET    | /weather/history/:districtId   | SA,RA,FO,A  | Historical weather data    |

### Query Parameters (GET /weather/history/:districtId)
```
?from=2024-01-01&to=2024-01-31
```

---

## Module 11: Irrigation Plans (`/irrigation-plans`)

| Method | Endpoint                           | Roles      | Description             |
|--------|------------------------------------|------------|-------------------------|
| GET    | /irrigation-plans                  | SA,RA,FO,A | List plans              |
| GET    | /irrigation-plans/:id              | SA,RA,FO,A | Get plan details        |
| POST   | /irrigation-plans                  | FO,A       | Create plan             |
| PATCH  | /irrigation-plans/:id              | FO,A       | Update plan             |
| POST   | /irrigation-plans/:id/approve      | RA,A       | Approve plan            |
| DELETE | /irrigation-plans/:id              | SA,RA,FO   | Delete plan             |

---

## Module 12: GIS (`/gis`)

| Method | Endpoint                      | Roles       | Description               |
|--------|-------------------------------|-------------|---------------------------|
| GET    | /gis/layers                   | All         | Available map layers      |
| GET    | /gis/layers/:id               | All         | Layer configuration       |
| POST   | /gis/layers                   | SA          | Create layer              |
| PATCH  | /gis/layers/:id               | SA          | Update layer              |
| DELETE | /gis/layers/:id               | SA          | Delete layer              |
| GET    | /gis/devices                  | SA,RA,FO    | Device GeoJSON            |
| GET    | /gis/farms                    | SA,RA       | Farm boundaries GeoJSON   |
| GET    | /gis/heatmap/soil-moisture    | SA,RA,FO,A  | Soil moisture heatmap     |
| GET    | /gis/heatmap/groundwater      | SA,RA,FO,A  | Groundwater heatmap       |
| GET    | /gis/regions                  | All         | Region boundaries GeoJSON |
| GET    | /gis/districts/:regionId      | All         | District boundaries       |

### GET /gis/devices Query Parameters
```
?regionId=uuid&districtId=uuid&farmId=uuid&status=ACTIVE&bounds=40.5,68.0,42.0,70.5
```

### GET /gis/devices Response
```json
{
  "success": true,
  "data": {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "geometry": { "type": "Point", "coordinates": [69.2401, 41.2995] },
        "properties": {
          "id": "uuid",
          "deviceUid": "DEV-UZ-TA-0042",
          "name": "Tashkent Station 42",
          "status": "ACTIVE",
          "batteryLevel": 87,
          "lastReading": {
            "soilMoisture": 42.5,
            "airTemperature": 28.3,
            "time": "2024-01-15T10:30:00Z"
          }
        }
      }
    ]
  }
}
```


---

## Module 13: Dashboard (`/dashboard`)

| Method | Endpoint                       | Roles       | Description               |
|--------|--------------------------------|-------------|---------------------------|
| GET    | /dashboard/overview            | SA,RA       | System-wide overview      |
| GET    | /dashboard/farm/:farmId        | FO,RA       | Farm dashboard data       |
| GET    | /dashboard/region/:regionId    | SA,RA       | Region dashboard data     |
| GET    | /dashboard/devices/status      | SA,RA       | All devices status        |
| GET    | /dashboard/charts/readings     | SA,RA,FO    | Chart data for readings   |

### GET /dashboard/overview Response
```json
{
  "success": true,
  "data": {
    "devices": { "total": 5200, "active": 4850, "offline": 280, "maintenance": 70 },
    "farms": { "total": 2100, "active": 1980 },
    "alerts": { "open": 45, "critical": 3, "high": 12 },
    "regions": { "total": 14, "withAlerts": 8 },
    "sensors": {
      "avgSoilMoisture": 38.5,
      "avgAirTemperature": 26.8,
      "avgAirHumidity": 52.3
    },
    "recommendations": { "active": 120, "pendingAck": 35 },
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

---

## Module 14: Notifications (`/notifications`)

| Method | Endpoint                        | Roles  | Description                 |
|--------|---------------------------------|--------|-----------------------------|
| GET    | /notifications/preferences      | All    | Get user notification prefs |
| PUT    | /notifications/preferences      | All    | Update notification prefs   |
| GET    | /notifications/history          | All    | Notification history        |

### PUT /notifications/preferences Request
```json
{
  "preferences": [
    { "channel": "TELEGRAM", "alertPriority": "CRITICAL", "isEnabled": true },
    { "channel": "TELEGRAM", "alertPriority": "HIGH", "isEnabled": true },
    { "channel": "EMAIL", "alertPriority": "CRITICAL", "isEnabled": true },
    { "channel": "SMS", "alertPriority": "CRITICAL", "isEnabled": true },
    { "channel": "PUSH", "alertPriority": "HIGH", "isEnabled": true },
    { "channel": "PUSH", "alertPriority": "MEDIUM", "isEnabled": false }
  ]
}
```

---

## Module 15: System Settings (`/settings`)

| Method | Endpoint                | Roles  | Description              |
|--------|-------------------------|--------|--------------------------|
| GET    | /settings               | SA     | Get all settings         |
| GET    | /settings/public        | All    | Get public settings      |
| PATCH  | /settings/:key          | SA     | Update setting           |

---

## Module 16: Translations (`/translations`)

| Method | Endpoint                     | Roles  | Description              |
|--------|------------------------------|--------|--------------------------|
| GET    | /translations/:namespace     | All    | Get namespace strings    |
| POST   | /translations/bulk           | SA     | Bulk upsert translations |
| PATCH  | /translations/:id            | SA     | Update single string     |
| GET    | /translations/export/:locale | SA     | Export all as JSON       |

---

## Module 17: Audit Logs (`/audit`)

| Method | Endpoint         | Roles  | Description              |
|--------|------------------|--------|--------------------------|
| GET    | /audit           | SA     | List audit logs          |
| GET    | /audit/:id       | SA     | Get audit log detail     |

### Query Parameters (GET /audit)
```
?page=1&limit=50&userId=uuid&action=user.create&resourceType=farms&from=2024-01-01&to=2024-01-15
```

---

## WebSocket Events (Socket.io)

### Client → Server
| Event              | Payload                         | Description            |
|--------------------|---------------------------------|------------------------|
| subscribe:farm     | { farmId: "uuid" }              | Subscribe to farm data |
| subscribe:device   | { deviceId: "uuid" }            | Subscribe to device    |
| subscribe:alerts   | { scope: "region", id: "uuid" } | Subscribe to alerts    |
| unsubscribe        | { channel: "farm:uuid" }        | Unsubscribe           |

### Server → Client
| Event              | Payload                          | Description            |
|--------------------|----------------------------------|------------------------|
| sensor:reading     | { deviceId, sensorId, value, time } | New reading        |
| device:status      | { deviceId, status, battery }    | Status change          |
| alert:new          | { alert object }                 | New alert triggered    |
| alert:resolved     | { alertId, resolvedBy }          | Alert resolved         |
| recommendation:new | { recommendation object }        | New recommendation     |

---

## Rate Limiting

| Endpoint Category | Limit              | Window   |
|-------------------|--------------------|----------|
| Auth endpoints    | 5 requests         | 1 minute |
| Standard API      | 100 requests       | 1 minute |
| Device ingestion  | 1000 requests      | 1 minute |
| Reports generation| 10 requests        | 1 hour   |
| Export endpoints  | 20 requests        | 1 hour   |

---

## HTTP Status Codes

| Code | Usage                                    |
|------|------------------------------------------|
| 200  | Success (GET, PATCH, DELETE)              |
| 201  | Created (POST)                           |
| 204  | No content (DELETE)                      |
| 400  | Validation error / bad request           |
| 401  | Unauthorized (missing/expired token)     |
| 403  | Forbidden (insufficient permissions)     |
| 404  | Resource not found                       |
| 409  | Conflict (duplicate resource)            |
| 422  | Unprocessable entity                     |
| 429  | Rate limited                             |
| 500  | Internal server error                    |

---

## Role Abbreviations

| Abbr | Role                 |
|------|----------------------|
| SA   | SUPER_ADMIN          |
| RA   | REGIONAL_ADMIN       |
| FO   | FARM_OWNER           |
| A    | AGRONOMIST           |
| R    | RESEARCHER           |
