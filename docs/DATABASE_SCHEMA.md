# D.B.Agro — Complete Database Schema

## Overview

- **Database**: PostgreSQL 15 + TimescaleDB + PostGIS
- **ORM**: Prisma 5.x
- **Strategy**: Normalized (3NF), partitioned time-series, indexed for analytics
- **Schemas**: `public` (core), `audit` (immutable logs), `ai` (ML pipeline)

---

## Entity Relationship Diagram (Text)

```
Regions ──< Districts ──< Farms ──< Fields
                              │
                              └──< Devices ──< Sensors ──< SensorReadings (hypertable)
                                       │
                                       └──< DeviceStatus

Users ──< UserRoles >── Roles ──< RolePermissions >── Permissions

Farms >── Users (ownership)
Districts >── Regions

Recommendations ──< RecommendationRules
Farms ──< IrrigationPlans
Farms ──< WeatherData

Alerts ──< AlertNotifications
SensorReadings ──► Alerts (trigger)

Reports ──< ReportItems
AuditLogs (append-only)
Translations (i18n)
```

---

## Tables

### 1. regions
```sql
CREATE TABLE regions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          VARCHAR(10) UNIQUE NOT NULL,        -- e.g. "UZ-TA" (Tashkent)
  name_uz       VARCHAR(255) NOT NULL,
  name_ru       VARCHAR(255) NOT NULL,
  name_en       VARCHAR(255) NOT NULL,
  geojson       JSONB,                              -- PostGIS boundary
  area_km2      DECIMAL(12,4),
  population    INTEGER,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_regions_code ON regions(code);
```

### 2. districts
```sql
CREATE TABLE districts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id     UUID NOT NULL REFERENCES regions(id) ON DELETE RESTRICT,
  code          VARCHAR(20) UNIQUE NOT NULL,
  name_uz       VARCHAR(255) NOT NULL,
  name_ru       VARCHAR(255) NOT NULL,
  name_en       VARCHAR(255) NOT NULL,
  geojson       JSONB,
  area_km2      DECIMAL(12,4),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_districts_region_id ON districts(region_id);
CREATE INDEX idx_districts_code ON districts(code);
```

### 3. roles
```sql
CREATE TABLE roles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(50) UNIQUE NOT NULL,        -- SUPER_ADMIN, REGIONAL_ADMIN, etc.
  display_name_uz VARCHAR(100) NOT NULL,
  display_name_ru VARCHAR(100) NOT NULL,
  display_name_en VARCHAR(100) NOT NULL,
  description   TEXT,
  is_system     BOOLEAN NOT NULL DEFAULT FALSE,     -- System roles cannot be deleted
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 4. permissions
```sql
CREATE TABLE permissions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource      VARCHAR(100) NOT NULL,              -- e.g. "farms", "devices"
  action        VARCHAR(50) NOT NULL,               -- create, read, update, delete, export
  scope         VARCHAR(50) NOT NULL DEFAULT 'global', -- global, region, farm, own
  description   TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(resource, action, scope)
);
```

### 5. role_permissions
```sql
CREATE TABLE role_permissions (
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
```

### 6. users
```sql
CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             VARCHAR(320) UNIQUE NOT NULL,
  phone             VARCHAR(20),
  password_hash     VARCHAR(255) NOT NULL,
  first_name        VARCHAR(100) NOT NULL,
  last_name         VARCHAR(100) NOT NULL,
  middle_name       VARCHAR(100),
  avatar_url        VARCHAR(500),
  locale            VARCHAR(5) NOT NULL DEFAULT 'uz',  -- uz, ru, en
  region_id         UUID REFERENCES regions(id),       -- NULL = national access
  district_id       UUID REFERENCES districts(id),
  telegram_chat_id  VARCHAR(50),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at     TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ                         -- soft delete
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_region_id ON users(region_id);
CREATE INDEX idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;
```

### 7. user_roles
```sql
CREATE TABLE user_roles (
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by   UUID REFERENCES users(id),
  assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
```

### 8. refresh_tokens
```sql
CREATE TABLE refresh_tokens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash    VARCHAR(255) UNIQUE NOT NULL,
  device_info   VARCHAR(500),
  ip_address    INET,
  expires_at    TIMESTAMPTZ NOT NULL,
  revoked_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

### 9. farms
```sql
CREATE TABLE farms (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id   UUID NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
  owner_id      UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  cadastral_number VARCHAR(50),
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  total_area_ha DECIMAL(10,4),
  address       TEXT,
  latitude      DECIMAL(10,8),
  longitude     DECIMAL(11,8),
  geojson       JSONB,                              -- Farm boundary polygon
  farm_type     VARCHAR(50),                        -- cotton, wheat, vegetable, fruit, mixed
  water_source  VARCHAR(50),                        -- canal, well, rain, drip, combined
  soil_type     VARCHAR(50),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ
);
CREATE INDEX idx_farms_district_id ON farms(district_id);
CREATE INDEX idx_farms_owner_id ON farms(owner_id);
CREATE INDEX idx_farms_location ON farms USING GIST (
  ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
```

### 10. fields
```sql
CREATE TABLE fields (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id       UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  area_ha       DECIMAL(10,4),
  crop_type     VARCHAR(100),
  planting_date DATE,
  harvest_date  DATE,
  growth_stage  VARCHAR(50),                        -- seedling, vegetative, flowering, maturity
  geojson       JSONB,                              -- Field polygon
  soil_type     VARCHAR(50),
  irrigation_method VARCHAR(50),
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_fields_farm_id ON fields(farm_id);
```

### 11. devices
```sql
CREATE TABLE devices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_uid      VARCHAR(50) UNIQUE NOT NULL,      -- Hardware unique ID e.g. "DEV-UZ-TA-0001"
  farm_id         UUID NOT NULL REFERENCES farms(id) ON DELETE RESTRICT,
  field_id        UUID REFERENCES fields(id),
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  device_type     VARCHAR(50) NOT NULL DEFAULT 'STATION', -- STATION, PROBE, GATEWAY
  protocol        VARCHAR(20) NOT NULL DEFAULT 'MQTT',    -- MQTT, HTTP, LORAWAN, GSM
  model           VARCHAR(100),
  manufacturer    VARCHAR(100),
  firmware_version VARCHAR(20),
  hardware_version VARCHAR(20),
  sim_iccid       VARCHAR(30),
  mac_address     VARCHAR(17),
  latitude        DECIMAL(10,8),
  longitude       DECIMAL(11,8),
  altitude_m      DECIMAL(8,2),
  installation_date DATE,
  last_maintenance_date DATE,
  api_key_hash    VARCHAR(255),                     -- For HTTP auth
  mqtt_client_id  VARCHAR(100),
  status          VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, ACTIVE, OFFLINE, MAINTENANCE, DECOMMISSIONED
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_devices_device_uid ON devices(device_uid);
CREATE INDEX idx_devices_farm_id ON devices(farm_id);
CREATE INDEX idx_devices_status ON devices(status);
CREATE INDEX idx_devices_location ON devices USING GIST (
  ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
```

### 12. sensors
```sql
CREATE TABLE sensors (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  sensor_type     VARCHAR(50) NOT NULL,   -- SOIL_MOISTURE, AIR_TEMP, AIR_HUMIDITY, WIND_DIR, GROUNDWATER
  name            VARCHAR(100) NOT NULL,
  unit            VARCHAR(20) NOT NULL,   -- %, °C, m, °, mm, lux, mS/cm
  min_value       DECIMAL(12,4),          -- Physical sensor range min
  max_value       DECIMAL(12,4),          -- Physical sensor range max
  alert_min       DECIMAL(12,4),          -- Alert threshold min
  alert_max       DECIMAL(12,4),          -- Alert threshold max
  calibration_offset DECIMAL(12,6) DEFAULT 0,
  calibration_multiplier DECIMAL(12,6) DEFAULT 1,
  depth_cm        INTEGER,                -- For soil sensors: depth below surface
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sensors_device_id ON sensors(device_id);
CREATE INDEX idx_sensors_type ON sensors(sensor_type);
```

### 13. sensor_readings  ← TimescaleDB Hypertable
```sql
CREATE TABLE sensor_readings (
  id              UUID NOT NULL DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES devices(id),
  sensor_id       UUID NOT NULL REFERENCES sensors(id),
  time            TIMESTAMPTZ NOT NULL,             -- Hypertable partition key
  value           DECIMAL(12,4) NOT NULL,
  raw_value       DECIMAL(12,4),                    -- Pre-calibration value
  quality         SMALLINT NOT NULL DEFAULT 100,    -- 0-100 data quality score
  is_anomaly      BOOLEAN NOT NULL DEFAULT FALSE,
  battery_level   SMALLINT,
  signal_quality  SMALLINT,
  PRIMARY KEY (id, time)
);
-- Convert to TimescaleDB hypertable
SELECT create_hypertable('sensor_readings', 'time', chunk_time_interval => INTERVAL '1 day');
-- Compression after 7 days
SELECT add_compression_policy('sensor_readings', INTERVAL '7 days');
-- Retention: keep raw data for 2 years
SELECT add_retention_policy('sensor_readings', INTERVAL '2 years');

CREATE INDEX idx_sr_device_time ON sensor_readings(device_id, time DESC);
CREATE INDEX idx_sr_sensor_time ON sensor_readings(sensor_id, time DESC);
CREATE INDEX idx_sr_time ON sensor_readings(time DESC);
```

### 14. device_status_logs
```sql
CREATE TABLE device_status_logs (
  id              UUID NOT NULL DEFAULT gen_random_uuid(),
  device_id       UUID NOT NULL REFERENCES devices(id),
  time            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status          VARCHAR(20) NOT NULL,             -- ONLINE, OFFLINE, LOW_BATTERY, ERROR
  battery_level   SMALLINT,
  signal_quality  SMALLINT,
  ip_address      INET,
  firmware_version VARCHAR(20),
  message         TEXT,
  PRIMARY KEY (id, time)
);
SELECT create_hypertable('device_status_logs', 'time', chunk_time_interval => INTERVAL '7 days');
CREATE INDEX idx_dsl_device_time ON device_status_logs(device_id, time DESC);
```

### 15. weather_data
```sql
CREATE TABLE weather_data (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id     UUID NOT NULL REFERENCES districts(id),
  time            TIMESTAMPTZ NOT NULL,
  source          VARCHAR(50) NOT NULL DEFAULT 'OPEN_METEO', -- OPEN_METEO, MANUAL
  temp_min        DECIMAL(5,2),
  temp_max        DECIMAL(5,2),
  temp_avg        DECIMAL(5,2),
  humidity_avg    DECIMAL(5,2),
  precipitation_mm DECIMAL(8,2),
  wind_speed_avg  DECIMAL(6,2),
  wind_direction  SMALLINT,
  solar_radiation DECIMAL(8,2),
  evapotranspiration DECIMAL(8,4),
  is_forecast     BOOLEAN NOT NULL DEFAULT FALSE,
  forecast_horizon_hours INTEGER,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_weather_district_time ON weather_data(district_id, time DESC);
CREATE INDEX idx_weather_forecast ON weather_data(district_id, is_forecast, time);
```

### 16. recommendations
```sql
CREATE TABLE recommendations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id         UUID REFERENCES farms(id),        -- NULL = regional/national
  field_id        UUID REFERENCES fields(id),
  district_id     UUID REFERENCES districts(id),
  region_id       UUID REFERENCES regions(id),
  created_by      UUID REFERENCES users(id),
  rule_id         UUID REFERENCES recommendation_rules(id),
  type            VARCHAR(50) NOT NULL,             -- IRRIGATION, FERTILIZATION, PEST_CONTROL, HARVEST, WARNING
  priority        VARCHAR(20) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
  title_uz        VARCHAR(500) NOT NULL,
  title_ru        VARCHAR(500),
  title_en        VARCHAR(500),
  body_uz         TEXT NOT NULL,
  body_ru         TEXT,
  body_en         TEXT,
  data_payload    JSONB,                            -- Supporting data/metrics that triggered this
  status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, ACKNOWLEDGED, RESOLVED, DISMISSED
  valid_from      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until     TIMESTAMPTZ,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_rec_farm_id ON recommendations(farm_id, status);
CREATE INDEX idx_rec_region_id ON recommendations(region_id, status);
CREATE INDEX idx_rec_created_at ON recommendations(created_at DESC);
CREATE INDEX idx_rec_type_status ON recommendations(type, status);
```

### 17. recommendation_rules
```sql
CREATE TABLE recommendation_rules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by      UUID REFERENCES users(id),
  name_uz         VARCHAR(255) NOT NULL,
  name_ru         VARCHAR(255),
  name_en         VARCHAR(255),
  description     TEXT,
  type            VARCHAR(50) NOT NULL,
  condition_json  JSONB NOT NULL,    -- Rule DSL: {"sensor":"SOIL_MOISTURE","op":"lt","value":30}
  action_json     JSONB NOT NULL,    -- Action config: {"priority":"HIGH","template":"irrigation_needed"}
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  applies_to_crops TEXT[],           -- ['cotton', 'wheat'] or NULL for all
  region_scope    UUID[],            -- Region IDs or NULL for all
  cooldown_hours  INTEGER DEFAULT 24, -- Min hours between same-type alerts per farm
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 18. alerts
```sql
CREATE TABLE alerts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id       UUID REFERENCES devices(id),
  sensor_id       UUID REFERENCES sensors(id),
  farm_id         UUID REFERENCES farms(id),
  region_id       UUID REFERENCES regions(id),
  triggered_by    VARCHAR(50) NOT NULL,             -- THRESHOLD, OFFLINE, BATTERY, RULE, MANUAL
  priority        VARCHAR(20) NOT NULL,             -- LOW, MEDIUM, HIGH, CRITICAL
  title_key       VARCHAR(255) NOT NULL,            -- i18n key
  message_key     VARCHAR(255) NOT NULL,            -- i18n key
  message_params  JSONB,                            -- Interpolation params
  sensor_value    DECIMAL(12,4),
  threshold_value DECIMAL(12,4),
  status          VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- OPEN, ACKNOWLEDGED, RESOLVED
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES users(id),
  resolved_at     TIMESTAMPTZ,
  resolved_by     UUID REFERENCES users(id),
  resolution_note TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_alerts_farm_status ON alerts(farm_id, status);
CREATE INDEX idx_alerts_device_id ON alerts(device_id, status);
CREATE INDEX idx_alerts_priority ON alerts(priority, status);
CREATE INDEX idx_alerts_created_at ON alerts(created_at DESC);
```

### 19. alert_notifications
```sql
CREATE TABLE alert_notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id        UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id),
  channel         VARCHAR(20) NOT NULL,             -- EMAIL, SMS, TELEGRAM, PUSH
  status          VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, SENT, DELIVERED, FAILED
  sent_at         TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  error_message   TEXT,
  retry_count     SMALLINT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_an_alert_id ON alert_notifications(alert_id);
CREATE INDEX idx_an_user_id ON alert_notifications(user_id, status);
```

### 20. notification_preferences
```sql
CREATE TABLE notification_preferences (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel         VARCHAR(20) NOT NULL,             -- EMAIL, SMS, TELEGRAM, PUSH
  alert_priority  VARCHAR(20) NOT NULL,             -- LOW, MEDIUM, HIGH, CRITICAL
  is_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  quiet_hours_from TIME,
  quiet_hours_to  TIME,
  UNIQUE(user_id, channel, alert_priority)
);
```

### 21. irrigation_plans
```sql
CREATE TABLE irrigation_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_id        UUID NOT NULL REFERENCES fields(id) ON DELETE CASCADE,
  created_by      UUID NOT NULL REFERENCES users(id),
  name            VARCHAR(255) NOT NULL,
  season          VARCHAR(20),                      -- spring, summer, autumn, winter
  year            SMALLINT NOT NULL,
  plan_data       JSONB NOT NULL,                   -- Scheduled events with volumes
  water_source    VARCHAR(50),
  total_volume_m3 DECIMAL(12,4),
  status          VARCHAR(20) NOT NULL DEFAULT 'DRAFT', -- DRAFT, ACTIVE, COMPLETED, CANCELLED
  notes           TEXT,
  approved_by     UUID REFERENCES users(id),
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ip_field_id ON irrigation_plans(field_id);
CREATE INDEX idx_ip_year_status ON irrigation_plans(year, status);
```

### 22. reports
```sql
CREATE TABLE reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by      UUID NOT NULL REFERENCES users(id),
  title           VARCHAR(500) NOT NULL,
  type            VARCHAR(50) NOT NULL,             -- DAILY, WEEKLY, MONTHLY, REGIONAL, NATIONAL, CUSTOM
  scope_type      VARCHAR(20) NOT NULL,             -- FARM, DISTRICT, REGION, NATIONAL
  scope_id        UUID,                             -- ID of farm/district/region
  period_start    DATE NOT NULL,
  period_end      DATE NOT NULL,
  format          VARCHAR(10) NOT NULL DEFAULT 'PDF', -- PDF, EXCEL, CSV
  status          VARCHAR(20) NOT NULL DEFAULT 'QUEUED', -- QUEUED, PROCESSING, COMPLETED, FAILED
  file_url        VARCHAR(500),                     -- MinIO URL
  file_size_bytes INTEGER,
  parameters      JSONB,                            -- Report generation params
  error_message   TEXT,
  generated_at    TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_reports_created_by ON reports(created_by, created_at DESC);
CREATE INDEX idx_reports_scope ON reports(scope_type, scope_id, period_start DESC);
CREATE INDEX idx_reports_status ON reports(status);
```

### 23. gis_layers
```sql
CREATE TABLE gis_layers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_uz         VARCHAR(255) NOT NULL,
  name_ru         VARCHAR(255),
  name_en         VARCHAR(255),
  layer_type      VARCHAR(50) NOT NULL,             -- STATIC, DYNAMIC, HEATMAP, CHOROPLETH
  source_type     VARCHAR(50) NOT NULL,             -- GEOJSON, TILE_URL, WMS, COMPUTED
  source_config   JSONB NOT NULL,                   -- URL, attribution, style options
  style_config    JSONB,                            -- Leaflet layer style
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_public       BOOLEAN NOT NULL DEFAULT FALSE,
  min_zoom        SMALLINT DEFAULT 5,
  max_zoom        SMALLINT DEFAULT 18,
  update_interval_sec INTEGER,
  sort_order      SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 24. audit_logs  (append-only, separate schema)
```sql
CREATE SCHEMA audit;

CREATE TABLE audit.audit_logs (
  id              BIGSERIAL,
  time            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id         UUID,
  user_email      VARCHAR(320),
  role            VARCHAR(50),
  action          VARCHAR(100) NOT NULL,            -- user.create, device.update, etc.
  resource_type   VARCHAR(100) NOT NULL,
  resource_id     VARCHAR(100),
  ip_address      INET,
  user_agent      TEXT,
  request_id      UUID,
  before_data     JSONB,
  after_data      JSONB,
  metadata        JSONB,
  PRIMARY KEY (id, time)
);
SELECT create_hypertable('audit.audit_logs', 'time',
  chunk_time_interval => INTERVAL '30 days',
  schema_name => 'audit',
  table_name => 'audit_logs'
);
CREATE INDEX idx_al_user_id ON audit.audit_logs(user_id, time DESC);
CREATE INDEX idx_al_resource ON audit.audit_logs(resource_type, resource_id, time DESC);
CREATE INDEX idx_al_action ON audit.audit_logs(action, time DESC);
```

### 25. translations
```sql
CREATE TABLE translations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace       VARCHAR(100) NOT NULL,            -- ui, recommendations, alerts, reports
  key             VARCHAR(500) NOT NULL,
  locale          VARCHAR(5) NOT NULL,              -- uz, ru, en
  value           TEXT NOT NULL,
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(namespace, key, locale)
);
CREATE INDEX idx_translations_ns_locale ON translations(namespace, locale);
```

### 26. system_settings
```sql
CREATE TABLE system_settings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key             VARCHAR(255) UNIQUE NOT NULL,
  value           JSONB NOT NULL,
  description     TEXT,
  is_public       BOOLEAN NOT NULL DEFAULT FALSE,   -- Expose to frontend
  updated_by      UUID REFERENCES users(id),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 27. ai_models (Phase 2 ready)
```sql
CREATE SCHEMA ai;

CREATE TABLE ai.models (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(255) NOT NULL,
  type            VARCHAR(100) NOT NULL,            -- YIELD_PREDICTION, DROUGHT, IRRIGATION_OPT
  version         VARCHAR(50) NOT NULL,
  provider        VARCHAR(50) NOT NULL,             -- LOCAL, REMOTE_API, CLOUD_ML
  endpoint_url    VARCHAR(500),
  config          JSONB NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT FALSE,
  accuracy_score  DECIMAL(5,4),
  last_trained_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai.inference_logs (
  id              UUID NOT NULL DEFAULT gen_random_uuid(),
  time            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  model_id        UUID NOT NULL REFERENCES ai.models(id),
  farm_id         UUID REFERENCES farms(id),
  input_data      JSONB NOT NULL,
  output_data     JSONB NOT NULL,
  latency_ms      INTEGER,
  PRIMARY KEY (id, time)
);
SELECT create_hypertable('ai.inference_logs', 'time');
```

---

## Continuous Aggregate Views (TimescaleDB)

```sql
-- Hourly averages per sensor (for fast dashboard queries)
CREATE MATERIALIZED VIEW sensor_readings_hourly
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 hour', time) AS bucket,
  sensor_id,
  device_id,
  AVG(value)   AS avg_value,
  MIN(value)   AS min_value,
  MAX(value)   AS max_value,
  COUNT(*)     AS reading_count,
  AVG(quality) AS avg_quality
FROM sensor_readings
GROUP BY bucket, sensor_id, device_id
WITH NO DATA;

SELECT add_continuous_aggregate_policy('sensor_readings_hourly',
  start_offset => INTERVAL '3 hours',
  end_offset   => INTERVAL '1 hour',
  schedule_interval => INTERVAL '1 hour'
);

-- Daily aggregates
CREATE MATERIALIZED VIEW sensor_readings_daily
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 day', time) AS bucket,
  sensor_id,
  device_id,
  AVG(value)   AS avg_value,
  MIN(value)   AS min_value,
  MAX(value)   AS max_value,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value) AS median_value,
  COUNT(*)     AS reading_count
FROM sensor_readings
GROUP BY bucket, sensor_id, device_id
WITH NO DATA;
```

---

## Seed Data Summary

| Table            | Seed Records                          |
|------------------|---------------------------------------|
| roles            | 5 system roles                        |
| permissions      | ~60 permissions (resources × actions) |
| role_permissions | Full permission matrix                |
| regions          | 14 regions of Uzbekistan              |
| districts        | ~200 districts                        |
| system_settings  | Default thresholds, app config        |
| users            | 1 superadmin (env-configured)         |
| gis_layers       | OSM base layer + admin boundaries     |
