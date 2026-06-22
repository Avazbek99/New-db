# D.B.Agro — Deployment Guide

## Quick Start (Development)

### Prerequisites
- Node.js 20+
- pnpm 9+
- Docker & Docker Compose

### 1. Start Infrastructure

```bash
docker compose -f docker-compose.dev.yml up -d
```

This starts:
- **PostgreSQL 15** + TimescaleDB + PostGIS on port 5432
- **Redis 7** on port 6379
- **EMQX 5.5** MQTT broker on port 1883 (dashboard: http://localhost:18083)
- **MinIO** object storage on port 9000 (console: http://localhost:9001)

### 2. Install Dependencies & Setup

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

### 3. Start Development

```bash
pnpm dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API Docs: http://localhost:3001/docs
- EMQX Dashboard: http://localhost:18083 (admin/public)
- MinIO Console: http://localhost:9001 (minio_access_key/minio_secret_key)

### Default Login
- Email: `admin@dbagro.uz`
- Password: `Admin@DBAgro2024!`

---

## Full Stack Docker (Staging/Demo)

```bash
# Build and run all services
docker compose up -d --build

# Check status
docker compose ps

# View logs
docker compose logs -f backend
```

Access at: http://localhost (via nginx)

---

## Production Deployment

### 1. Configure Environment

```bash
cp .env.docker .env
# Edit .env with production secrets
```

### 2. Deploy with Monitoring

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### 3. Services Available
| Service      | Internal Port | External Access      |
|--------------|---------------|----------------------|
| Frontend     | 3000          | https://DOMAIN/      |
| Backend API  | 3001          | https://DOMAIN/api/  |
| EMQX         | 1883          | mqtt://DOMAIN:1883   |
| Grafana      | 3000          | https://DOMAIN/grafana |
| Prometheus   | 9090          | Internal only        |
| MinIO        | 9000          | Internal only        |

### 4. SSL/TLS

Place certificates in `infrastructure/nginx/ssl/`:
```
infrastructure/nginx/ssl/
├── fullchain.pem
└── privkey.pem
```

### 5. Database Backups

Automatic daily backups via `pgbackup` service:
- Retention: 7 daily, 4 weekly, 6 monthly
- Location: `pgbackup_data` Docker volume

Manual backup:
```bash
docker compose exec postgres pg_dump -U dbagro dbagro > backup_$(date +%Y%m%d).sql
```

---

## Scaling

### Horizontal Scaling (Phase 2-3)

```yaml
# In docker-compose.prod.yml
backend:
  deploy:
    replicas: 3

frontend:
  deploy:
    replicas: 2
```

### Database Scaling

1. Add read replicas via PostgreSQL streaming replication
2. Enable pgBouncer for connection pooling
3. TimescaleDB handles time-series partitioning automatically

---

## Health Checks

```bash
# Backend health
curl http://localhost:3001/api/v1/health

# All container statuses
docker compose ps

# Resource usage
docker stats
```

---

## Troubleshooting

### Database Connection Issues
```bash
docker compose logs postgres
docker compose exec postgres pg_isready -U dbagro
```

### Redis Issues
```bash
docker compose exec redis redis-cli ping
docker compose exec redis redis-cli info memory
```

### MQTT Broker
```bash
docker compose exec emqx emqx ctl status
docker compose exec emqx emqx ctl clients list
```
