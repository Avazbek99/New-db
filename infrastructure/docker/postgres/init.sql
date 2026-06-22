-- D.B.Agro: PostgreSQL initialization script
-- This runs when the container is first created

-- Create the database if it doesn't exist
-- (Docker already creates it via POSTGRES_DB env var)

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create schemas
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS ai;

-- Grant permissions
GRANT ALL ON SCHEMA public TO dbagro;
GRANT ALL ON SCHEMA audit TO dbagro;
GRANT ALL ON SCHEMA ai TO dbagro;

-- Set timezone
SET timezone = 'Asia/Tashkent';
ALTER DATABASE dbagro SET timezone TO 'Asia/Tashkent';
