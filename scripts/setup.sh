#!/bin/bash
# D.B.Agro - Development Environment Setup Script

set -e

echo "========================================="
echo "  D.B.Agro - Development Setup"
echo "========================================="
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "Node.js is required but not installed."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required. Install: npm i -g pnpm"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed."; exit 1; }

echo "[1/5] Creating environment file..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "  Created .env from .env.example"
  echo "  IMPORTANT: Update secrets in .env before running!"
else
  echo "  .env already exists, skipping"
fi

echo ""
echo "[2/5] Installing dependencies..."
pnpm install

echo ""
echo "[3/5] Starting infrastructure services..."
docker compose up -d postgres redis emqx minio

echo ""
echo "[4/5] Waiting for PostgreSQL to be ready..."
until docker compose exec postgres pg_isready -U dbagro; do
  echo "  Waiting..."
  sleep 2
done
echo "  PostgreSQL is ready!"

echo ""
echo "[5/5] Running database migrations and seed..."
pnpm db:generate
pnpm db:migrate
pnpm db:seed

echo ""
echo "========================================="
echo "  Setup Complete!"
echo ""
echo "  Start development:"
echo "    pnpm dev"
echo ""
echo "  Services:"
echo "    Frontend: http://localhost:3000"
echo "    Backend:  http://localhost:3001"
echo "    EMQX:    http://localhost:18083"
echo "    MinIO:   http://localhost:9001"
echo "========================================="
