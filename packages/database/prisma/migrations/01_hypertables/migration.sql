-- D.B.Agro: Convert tables to TimescaleDB hypertables
-- This migration runs AFTER the initial Prisma schema migration

-- Convert sensor_readings to hypertable (partitioned by 1 day)
SELECT create_hypertable(
  'sensor_readings', 'time',
  chunk_time_interval => INTERVAL '1 day',
  if_not_exists => TRUE
);

-- Compression policy: compress chunks older than 7 days
SELECT add_compression_policy('sensor_readings', INTERVAL '7 days', if_not_exists => TRUE);

-- Retention policy: drop chunks older than 2 years
SELECT add_retention_policy('sensor_readings', INTERVAL '2 years', if_not_exists => TRUE);

-- Convert device_status_logs to hypertable (partitioned by 7 days)
SELECT create_hypertable(
  'device_status_logs', 'time',
  chunk_time_interval => INTERVAL '7 days',
  if_not_exists => TRUE
);

-- Convert audit_logs to hypertable (partitioned by 30 days)
SELECT create_hypertable(
  'audit.audit_logs', 'time',
  chunk_time_interval => INTERVAL '30 days',
  if_not_exists => TRUE
);

-- Retention policy for audit logs: keep for 5 years
SELECT add_retention_policy('audit.audit_logs', INTERVAL '5 years', if_not_exists => TRUE);

-- Convert ai_inference_logs to hypertable
SELECT create_hypertable(
  'ai.ai_inference_logs', 'time',
  chunk_time_interval => INTERVAL '7 days',
  if_not_exists => TRUE
);

-- ═══════════════════════════════════════════
-- CONTINUOUS AGGREGATES
-- ═══════════════════════════════════════════

-- Hourly aggregates for sensor readings
CREATE MATERIALIZED VIEW IF NOT EXISTS sensor_readings_hourly
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 hour', time) AS bucket,
  sensor_id,
  device_id,
  AVG(value)::DECIMAL(12,4)   AS avg_value,
  MIN(value)::DECIMAL(12,4)   AS min_value,
  MAX(value)::DECIMAL(12,4)   AS max_value,
  COUNT(*)                     AS reading_count,
  AVG(quality)::SMALLINT       AS avg_quality
FROM sensor_readings
GROUP BY bucket, sensor_id, device_id
WITH NO DATA;

-- Refresh policy for hourly: every hour, 3-hour lag
SELECT add_continuous_aggregate_policy('sensor_readings_hourly',
  start_offset => INTERVAL '3 hours',
  end_offset   => INTERVAL '1 hour',
  schedule_interval => INTERVAL '1 hour',
  if_not_exists => TRUE
);

-- Daily aggregates for sensor readings
CREATE MATERIALIZED VIEW IF NOT EXISTS sensor_readings_daily
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 day', time)  AS bucket,
  sensor_id,
  device_id,
  AVG(value)::DECIMAL(12,4)   AS avg_value,
  MIN(value)::DECIMAL(12,4)   AS min_value,
  MAX(value)::DECIMAL(12,4)   AS max_value,
  COUNT(*)                     AS reading_count
FROM sensor_readings
GROUP BY bucket, sensor_id, device_id
WITH NO DATA;

-- Refresh policy for daily: every day, 1-day lag
SELECT add_continuous_aggregate_policy('sensor_readings_daily',
  start_offset => INTERVAL '3 days',
  end_offset   => INTERVAL '1 day',
  schedule_interval => INTERVAL '1 day',
  if_not_exists => TRUE
);

-- ═══════════════════════════════════════════
-- SPATIAL INDEXES
-- ═══════════════════════════════════════════

-- Spatial index on devices (for GIS map queries)
CREATE INDEX IF NOT EXISTS idx_devices_geom
  ON devices USING GIST (
    ST_SetSRID(ST_MakePoint(
      CAST(longitude AS float8),
      CAST(latitude AS float8)
    ), 4326)
  )
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Spatial index on farms
CREATE INDEX IF NOT EXISTS idx_farms_geom
  ON farms USING GIST (
    ST_SetSRID(ST_MakePoint(
      CAST(longitude AS float8),
      CAST(latitude AS float8)
    ), 4326)
  )
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
