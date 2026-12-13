# One command set for both apps. Run `make help` for the list.
.PHONY: help install dev test lint seed gen-api migrate

# Override to run beside other apps, e.g. `make dev API_PORT=8010 WEB_PORT=3010`.
API_PORT ?= 8000
WEB_PORT ?= 3000

help: ## Show the available commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-9s %s\n", $$1, $$2}'

install: ## Install backend and frontend dependencies, create local .env files
	cd backend && uv sync
	cd frontend && npm ci
	@[ -f backend/.env ] || cp backend/.env.example backend/.env
	@[ -f frontend/.env.local ] || cp frontend/.env.example frontend/.env.local

migrate: ## Apply database migrations
	cd backend && uv run alembic upgrade head

dev: migrate ## Run the API on :API_PORT (8000) and the web app on :WEB_PORT (3000); Ctrl+C stops both
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port $(API_PORT)) & \
	(cd frontend && npm run dev -- -H 0.0.0.0 --port $(WEB_PORT)) & \
	wait

test: ## Run backend and frontend tests
	cd backend && uv run pytest
	cd frontend && npm test

lint: ## Lint, format-check and type-check both apps
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy app
	cd frontend && npm run lint && npm run typecheck

seed: migrate ## Reset the demo data (deletes all forms, then seeds)
	cd backend && uv run python -m app.seed.run --reset

gen-api: ## Export the OpenAPI schema and regenerate the frontend's API types
	cd backend && uv run python -m app.scripts.export_openapi openapi.json
	cd frontend && npm run gen:api
