# D.B.Agro — Complete System Architecture

## Overview

D.B.Agro is a national-scale IoT-based Agricultural Monitoring, Data Collection,
Analytics, and Decision Support Platform designed for Uzbekistan. The platform
supports thousands of concurrent IoT devices and users across all regions.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         INTERNET / WAN                              │
└────────────┬───────────────────────────────────────┬────────────────┘
             │                                       │
    ┌────────▼────────┐                   ┌──────────▼──────────┐
    │   IoT Devices   │                   │   Web / Mobile      │
    │  (MQTT/HTTP/    │                   │   Clients           │
    │   LoRaWAN/GSM)  │                   │   (Next.js PWA)     │
    └────────┬────────┘                   └──────────┬──────────┘
             │                                       │
┌────────────▼───────────────────────────────────────▼────────────────┐
│                          NGINX (Reverse Proxy / TLS Termination)     │
│                          Rate Limiting | WAF | Load Balancing        │
└──────┬────────────────────────────────────────────┬─────────────────┘
       │                                            │
┌──────▼──────────┐                    ┌────────────▼────────────┐
│  MQTT Broker    │                    │   NestJS API Gateway    │
│  (EMQX)         │◄──────────────────►│   (REST + WebSocket)    │
│  Port 1883/8883 │                    │   Port 3001             │
└──────┬──────────┘                    └────────────┬────────────┘
       │                                            │
       │              ┌─────────────────────────────┤
       │              │                             │
┌──────▼──────┐ ┌─────▼──────┐           ┌─────────▼─────────┐
│  IoT        │ │   Redis     │           │   BullMQ          │
│  Consumer   │ │   Cache +   │           │   Job Queues      │
│  Service    │ │   Sessions  │           │   (Alerts,        │
│             │ │   Pub/Sub   │           │    Reports,       │
└──────┬──────┘ └─────────────┘           │    Notifications) │
       │                                  └─────────┬─────────┘
       │                                            │
┌──────▼────────────────────────────────────────────▼──────────────────┐
│                         PostgreSQL 15                                  │
│                    (Primary + Read Replicas)                           │
│         TimescaleDB extension for time-series sensor data              │
│              Partitioned by date, indexed by device/region             │
└───────────────────────────────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────┐
│             External Integrations                │
│  ┌──────────────┐  ┌──────────┐  ┌───────────┐  │
│  │ Weather API  │  │  Telegram│  │  SMS GW   │  │
│  │ (Open-Meteo) │  │  Bot API │  │  (Eskiz)  │  │
│  └──────────────┘  └──────────┘  └───────────┘  │
│  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  Email SMTP  │  │  MinIO (Object Storage)  │  │
│  └──────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

---

## 2. Technology Stack

### Frontend
| Component        | Technology              | Version   |
|------------------|-------------------------|-----------|
| Framework        | Next.js (App Router)    | 14.x      |
| Language         | TypeScript              | 5.x       |
| Styling          | TailwindCSS             | 3.x       |
| UI Components    | shadcn/ui               | latest    |
| State Management | Zustand                 | 4.x       |
| Data Fetching    | TanStack Query          | 5.x       |
| Forms            | React Hook Form + Zod   | latest    |
| Charts           | Recharts                | 2.x       |
| Maps             | Leaflet + react-leaflet | 4.x       |
| i18n             | next-intl               | 3.x       |
| WebSocket        | Socket.io-client        | 4.x       |
| Auth             | NextAuth.js             | 5.x       |

### Backend
| Component        | Technology              | Version   |
|------------------|-------------------------|-----------|
| Framework        | NestJS                  | 10.x      |
| Language         | TypeScript              | 5.x       |
| ORM              | Prisma                  | 5.x       |
| Database         | PostgreSQL + TimescaleDB| 15.x      |
| Cache            | Redis (ioredis)         | 7.x       |
| Queue            | BullMQ                  | 5.x       |
| MQTT             | EMQX + nestjs-mqtt      | latest    |
| WebSocket        | Socket.io               | 4.x       |
| Validation       | class-validator + Zod   | latest    |
| Auth             | Passport + JWT          | latest    |
| Docs             | Swagger/OpenAPI         | latest    |
| File Storage     | MinIO SDK               | 7.x       |

### Infrastructure
| Component        | Technology              |
|------------------|-------------------------|
| Containerization | Docker + Docker Compose |
| Reverse Proxy    | Nginx                   |
| MQTT Broker      | EMQX                    |
| Object Storage   | MinIO                   |
| CI/CD            | GitHub Actions          |
| Monitoring       | Prometheus + Grafana    |
| Log Aggregation  | Loki + Promtail         |
| Secrets          | .env + Docker Secrets   |

---

## 3. Monorepo Structure

```
dbagro/
├── apps/
│   ├── backend/               # NestJS API
│   └── frontend/              # Next.js App
├── packages/
│   ├── shared/                # Shared types, DTOs, constants
│   ├── database/              # Prisma schema + migrations
│   └── ui/                    # Shared UI components (future)
├── infrastructure/
│   ├── docker/                # Dockerfiles
│   ├── nginx/                 # Nginx config
│   ├── emqx/                  # MQTT broker config
│   └── monitoring/            # Prometheus + Grafana
├── docs/                      # Architecture docs
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_SPECIFICATION.md
│   └── DEPLOYMENT.md
├── scripts/                   # Utility scripts
├── .github/
│   └── workflows/             # CI/CD pipelines
├── docker-compose.yml
├── docker-compose.prod.yml
├── turbo.json
└── package.json
```

---

## 4. IoT Communication Architecture

### MQTT Topic Structure
```
dbagro/
├── devices/{deviceId}/telemetry      # Sensor data (QoS 1)
├── devices/{deviceId}/status         # Online/offline/battery (QoS 1)
├── devices/{deviceId}/commands       # Server→Device commands (QoS 2)
├── devices/{deviceId}/ack            # Command acknowledgment (QoS 1)
├── regions/{regionId}/alerts         # Regional alert broadcasts
└── system/broadcast                  # System-wide messages
```

### Device Message Payload (JSON)
```json
{
  "deviceId": "DEV-UZ-001-0001",
  "timestamp": "2024-01-15T10:30:00Z",
  "firmwareVersion": "2.1.0",
  "batteryLevel": 87,
  "signalQuality": -65,
  "location": { "lat": 41.2995, "lng": 69.2401 },
  "sensors": {
    "soilMoisture": { "value": 42.5, "unit": "%" },
    "airTemperature": { "value": 28.3, "unit": "°C" },
    "airHumidity": { "value": 65.1, "unit": "%" },
    "windDirection": { "value": 225, "unit": "°" },
    "groundwaterLevel": { "value": 2.4, "unit": "m" }
  }
}
```

### Connection Protocol Matrix
| Protocol  | Use Case              | Auth Method       | TLS  |
|-----------|-----------------------|-------------------|------|
| MQTT      | Primary IoT comms     | Client cert + PSK | Yes  |
| MQTT-WS   | Browser-based devices | JWT token         | Yes  |
| HTTP POST | Batch upload          | API Key           | Yes  |
| LoRaWAN   | Long-range low-power  | DevEUI + AppKey   | N/A  |
| CoAP      | Future support        | DTLS              | Yes  |

---

## 5. Authentication & Authorization

### JWT Token Flow
```
Client → POST /auth/login → {accessToken (15min), refreshToken (7d)}
Client → GET /api/* with Bearer token
API    → Validate JWT → Extract user + roles + permissions
API    → RBAC guard checks permission → Allow/Deny
API    → Audit log entry written
```

### Role Hierarchy
```
SuperAdmin
  └── can impersonate any role
  └── full system access

RegionalAdmin
  └── scoped to assigned region(s)
  └── manages farms, devices, users in region

FarmOwner
  └── scoped to owned farms
  └── manages own devices, views own data

Agronomist
  └── can view all farms in assigned region
  └── creates and manages recommendations

Researcher
  └── read-only access to anonymized data
  └── export capabilities
```

### Permission Matrix (abbreviated)
| Resource          | SuperAdmin | RegionalAdmin | FarmOwner | Agronomist | Researcher |
|-------------------|------------|---------------|-----------|------------|------------|
| Users             | CRUD       | R (region)    | -         | -          | -          |
| Regions           | CRUD       | R             | R         | R          | R          |
| Farms             | CRUD       | CRUD (region) | CRUD (own)| R          | R anon     |
| Devices           | CRUD       | CRUD (region) | CRUD (farm)| R         | -          |
| SensorReadings    | CRUD       | R (region)    | R (farm)  | R          | R anon     |
| Recommendations   | CRUD       | CRUD (region) | R         | CRUD       | R          |
| Reports           | CRUD       | CRUD (region) | R (farm)  | CRUD       | R (anon)   |
| Alerts            | CRUD       | CRUD (region) | R (farm)  | R          | -          |
| AI Config         | CRUD       | -             | -         | -          | -          |
| GIS Layers        | CRUD       | R             | R         | R          | R          |

---

## 6. Data Flow Architecture

### Sensor Data Ingestion Flow
```
IoT Device
    │ MQTT publish (QoS 1)
    ▼
EMQX Broker (authentication + ACL)
    │ Internal forward
    ▼
NestJS MQTT Consumer
    │ Validate + deserialize
    ▼
Data Validation Service
    │ Schema check + range validation
    ▼
BullMQ: sensor-readings queue
    │ Async processing
    ▼
┌───────────────────────────────┐
│  SensorReadings Worker        │
│  1. Write to PostgreSQL       │
│  2. Update Redis cache        │
│  3. Check alert thresholds    │
│  4. Emit WebSocket event      │
│  5. Trigger AI inference (P2) │
└───────────────────────────────┘
    │
    ├──► Dashboard (WebSocket broadcast)
    ├──► Alert Service (if threshold breached)
    └──► Analytics aggregation (async)
```

### Alert Processing Flow
```
Alert triggered
    │
    ▼
Alert Service
    │ Evaluate priority (LOW/MEDIUM/HIGH/CRITICAL)
    │ Check notification preferences
    ▼
BullMQ: notifications queue
    │
    ├──► Email Worker (Nodemailer)
    ├──► Telegram Worker (Bot API)
    ├──► SMS Worker (Eskiz.uz)
    └──► Push Worker (Firebase FCM)
```

---

## 7. Caching Strategy

| Data Type              | Cache Layer   | TTL      | Strategy        |
|------------------------|---------------|----------|-----------------|
| User sessions          | Redis         | 15 min   | Write-through   |
| Latest device readings | Redis Hash    | 60 sec   | Write-through   |
| Dashboard summary      | Redis         | 30 sec   | Cache-aside     |
| Region statistics      | Redis         | 5 min    | Cache-aside     |
| Weather data           | Redis         | 1 hour   | Cache-aside     |
| User permissions       | Redis         | 5 min    | Write-through   |
| Translation messages   | In-memory     | App life | Pre-load        |
| Reports (generated)    | MinIO         | 30 days  | Write-once      |

---

## 8. Scalability Architecture

### Horizontal Scaling Plan
```
Phase 1 (< 1,000 devices):    1 API instance, 1 DB, 1 Redis
Phase 2 (1,000–10,000):       3 API instances, 1 primary + 1 replica DB
Phase 3 (10,000–100,000):     API cluster, DB primary + 2 replicas + pgBouncer
Phase 4 (national scale):     K8s cluster, distributed MQTT, Patroni HA
```

### Database Scaling
- TimescaleDB hypertable on `sensor_readings` partitioned by `time`
- Automatic chunk compression after 7 days
- Continuous aggregate materialized views for hourly/daily stats
- Read replicas for analytics queries
- pgBouncer connection pooling

---

## 9. GIS Architecture

### Map Layers
| Layer              | Source          | Update Freq  | Type        |
|--------------------|-----------------|--------------|-------------|
| Base map           | OpenStreetMap   | Static       | Tile        |
| Administrative     | Local GeoJSON   | Monthly      | Vector      |
| Device locations   | PostgreSQL      | Real-time    | Point       |
| Soil moisture      | Interpolated    | 15 min       | Heatmap     |
| Groundwater        | Interpolated    | 1 hour       | Choropleth  |
| Farm boundaries    | User-defined    | On change    | Polygon     |
| Alert zones        | Computed        | Real-time    | Overlay     |

### Spatial Data Stack
- PostGIS extension on PostgreSQL
- GeoJSON API endpoints
- Client-side rendering with Leaflet
- Turf.js for spatial calculations (interpolation, clustering)

---

## 10. AI Module Architecture (Phase 2 Ready)

```
AI Module Interface (Abstract)
├── IYieldPredictionModel
├── IWaterDemandModel
├── IDroughtPredictionModel
├── IDiseaseRiskModel
└── IIrrigationOptimizationModel

Implementations (pluggable):
├── LocalMLModel (TensorFlow.js / ONNX)
├── RemoteMLService (REST API to ML server)
└── CloudMLModel (AWS SageMaker / Azure ML)

Data Pipeline:
SensorReadings → FeatureStore → ModelInference → Recommendations
```

---

## 11. Security Architecture

### Defense Layers
1. **Network**: Nginx WAF, rate limiting, IP allowlisting for admin
2. **Transport**: TLS 1.3 everywhere, HSTS headers
3. **Authentication**: JWT + refresh token rotation, device certificates
4. **Authorization**: RBAC with resource-level permissions
5. **Input Validation**: Zod schemas on all inputs
6. **Data**: Column-level encryption for PII, anonymization for researchers
7. **Audit**: Immutable audit log for all state changes
8. **Monitoring**: Anomaly detection on device data, failed auth tracking

### OWASP Top 10 Mitigations
| OWASP                  | Mitigation                                    |
|------------------------|-----------------------------------------------|
| Broken Access Control  | RBAC guards on every endpoint                 |
| Cryptographic Failures | TLS everywhere, bcrypt for passwords          |
| Injection              | Prisma parameterized queries, Zod validation  |
| Insecure Design        | Threat model per module                       |
| Security Misconfiguration | Hardened Docker, no default passwords      |
| Vulnerable Components  | Dependabot + npm audit in CI                  |
| Auth Failures          | JWT rotation, brute force protection          |
| Integrity Failures     | HMAC on device payloads, signed tokens        |
| Logging Failures       | Centralized audit log + Loki                  |
| SSRF                   | Allowlist for external HTTP requests          |

---

## 12. Internationalization Architecture

### Supported Locales
| Code | Language | Direction |
|------|----------|-----------|
| uz   | Uzbek    | LTR       |
| ru   | Russian  | LTR       |
| en   | English  | LTR       |

### i18n Implementation
- **Frontend**: `next-intl` with App Router integration
- **Backend**: `nestjs-i18n` for error messages and notifications
- **Database**: `translations` table for dynamic content (recommendations, alerts)
- **Routing**: `/{locale}/path` URL structure
- **Fallback**: uz → en chain

### Translation File Structure
```
apps/frontend/messages/
├── uz.json
├── ru.json
└── en.json

apps/backend/src/i18n/
├── uz/
│   ├── validation.json
│   └── notifications.json
├── ru/
└── en/
```
