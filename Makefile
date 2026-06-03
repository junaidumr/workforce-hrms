APP_DIR := attendance-system

db-wipe:
	docker compose down -v

db-up:
	docker compose up -d

migrate:
	cd $(APP_DIR) && npm run db:setup

dev:
	cd $(APP_DIR) && npm run dev

all:
	docker compose down
	docker compose up -d
	sleep 5
	$(MAKE) migrate
	$(MAKE) dev
