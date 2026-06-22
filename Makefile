# ═══════════════════════════════════════════════
# D.B.Agro — Development & Operations Makefile
# ═══════════════════════════════════════════════

.PHONY: help install dev build test lint clean docker-up docker-down docker-logs db-migrate db-seed db-studio deploy-staging deploy-prod

# Default target
help: ## Show this help
	@echo ""
	@echo "  D.B.Agro — Available Commands"
	@echo "  ──────────────────────────────────"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'
	@echo ""

# ─── Development ───

install: ## Install all dependencies
	pnpm install

dev: ## Start development (infra + apps)
	docker compose -f docker-compose.dev.yml up -d
	@echo "⏳ Waiting for services..."
	@sleep 5
	pnpm dev

dev-infra: ## Start only infrastructure services
	docker compose -f docker-compose.dev.yml up -d

dev-apps: ## Start only app dev servers
	pnpm dev

build: ## Build all packages
	pnpm build

test: ## Run all tests
	pnpm test

lint: ## Lint all code
	pnpm lint

format: ## Format all code
	pnpm format

clean: ## Clean all build artifacts
	pnpm clean
	rm -rf node_modules

# ─── Database ───

db-generate: ## Generate Prisma client
	pnpm db:generate

db-migrate: ## Run database migrations
	pnpm db:migrate

db-seed: ## Seed database with initial data
	pnpm db:seed

db-studio: ## Open Prisma Studio
	pnpm db:studio

db-reset: ## Reset database (DESTRUCTIVE)
	pnpm --filter @dbagro/database exec prisma migrate reset --force

# ─── Docker ───

docker-up: ## Start full stack in Docker
	docker compose up -d --build

docker-down: ## Stop all Docker services
	docker compose down

docker-down-v: ## Stop + remove volumes (DESTRUCTIVE)
	docker compose down -v

docker-logs: ## Follow all logs
	docker compose logs -f

docker-ps: ## Show container status
	docker compose ps

docker-stats: ## Show resource usage
	docker stats --no-stream

# ─── Production ───

docker-prod: ## Start production stack
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

deploy-staging: ## Deploy to staging (manual trigger)
	gh workflow run deploy.yml -f environment=staging

deploy-prod: ## Deploy to production (manual trigger)
	gh workflow run deploy.yml -f environment=production

# ─── Maintenance ───

backup: ## Create database backup
	docker compose exec postgres pg_dump -U dbagro dbagro > backup_$$(date +%Y%m%d_%H%M%S).sql
	@echo "✅ Backup created"

prune: ## Clean unused Docker resources
	docker system prune -f
	docker volume prune -f
