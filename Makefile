.PHONY: infra dev dev-backend dev-frontend test build clean

ifeq ($(OS),Windows_NT)
BIN_EXT := .exe
else
BIN_EXT :=
endif

# 1. 启动本地 Postgres 和 Redis
infra:
	docker compose up -d

# 2. 并行启动后端 (优先 Air，否则 go run) + 前端开发服 (Vite)
dev:
	@make -j2 dev-backend dev-frontend

dev-backend:
	cd backend && (command -v air >/dev/null 2>&1 && air || go run ./cmd/server)

dev-frontend:
	cd frontend && pnpm dev

# 3. 运行前后端单元测试
test:
	cd backend && go test -v ./...
	cd frontend && pnpm test

# 4. 单二进制打包：先构建前端 -> 复制到 Go embed 目录 -> 编译 Go
build:
	cd frontend && pnpm build
	rm -rf backend/web/dist && cp -r frontend/dist backend/web/dist
	cd backend && CGO_ENABLED=0 go build -o ../bin/app$(BIN_EXT) ./cmd/server

clean:
	rm -rf bin backend/web/dist frontend/dist
