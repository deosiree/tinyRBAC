.PHONY: infra dev dev-backend dev-frontend build clean

# 1. 启动本地 Postgres 和 Redis
infra:
	docker compose up -d

# 2. 并行启动后端热重载 (Air) + 前端开发服 (Vite)
dev:
	@make -j2 dev-backend dev-frontend

dev-backend:
	cd backend && air

dev-frontend:
	cd frontend && pnpm dev

# 3. 单二进制打包：先构建前端 -> 复制到 Go embed 目录 -> 编译 Go
build:
	cd frontend && pnpm build
	rm -rf backend/web/dist && cp -r frontend/dist backend/web/dist
	cd backend && CGO_ENABLED=0 go build -o ../bin/app ./cmd/server

clean:
	rm -rf bin backend/web/dist frontend/dist
