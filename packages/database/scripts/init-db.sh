#!/bin/bash
# D.B.Agro - Database Initialization Script
# Runs extensions, Prisma migration, hypertables, and seed

set -e

echo "════════════════════════════════════════════"
echo "  D.B.Agro Database Initialization"
echo "════════════════════════════════════════════"

DB_URL="${DATABASE_URL:-postgresql://dbagro:dbagro_secret@localhost:5432/dbagro}"

echo ""
echo "[1/5] Applying PostgreSQL extensions..."
psql "$DB_URL" -f prisma/migrations/00_extensions/migration.sql 2>/dev/null || true

echo ""
echo "[2/5] Generating Prisma client..."
npx prisma generate

echo ""
echo "[3/5] Applying Prisma migrations..."
npx prisma migrate deploy

echo ""
echo "[4/5] Applying TimescaleDB hypertables & continuous aggregates..."
psql "$DB_URL" -f prisma/migrations/01_hypertables/migration.sql 2>/dev/null || true

echo ""
echo "[5/5] Running seed data..."
npx tsx prisma/seed.ts

echo ""
echo "════════════════════════════════════════════"
echo "  Database initialization complete!"
echo "════════════════════════════════════════════"
