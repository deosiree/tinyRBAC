# tinyRBAC (极简全栈冷启动底座)

一个面向个人与小团队的极简 Monorepo 全栈模板（React + Vite + Go + Gin + GORM），用于快速冷启动带多租户 RBAC 的管理系统或工具类应用。

## 设计原则（做减法）

- **内置（核心底座）**：
  - 多租户 RBAC（租户 - 用户 - 角色 - 菜单）与基础租户数据隔离
  - 双模式认证接口（支持通过 `AUTH_MODE=jwt | session` 切换 JWT 与 Redis Cookie-Session）
  - 极简三层后端（`handler -> service -> model`），不引入重型依赖注入框架
  - 开发期前后端分离热重载，部署期通过 `//go:embed` 打成单二进制文件
- **刻意不包含（按需扩展）**：
  - 不内置支付、消息队列、多标签页缓存、复杂审计日志、国际化、主题换肤引擎

## 快速开始

### 方式一：零后端秒级体验（内置前端 Mock 引擎）

```bash
cd frontend && pnpm install
make dev-mock
```

> 也可在登录页顶部直接点击「切换为本地 Mock」，无需启动 Docker / PostgreSQL / Redis，即可完整体验多租户（`default` / `acme`）动态菜单、按钮级 `<Can>` 权限与用户 CRUD。

### 方式二：完整全栈开发（Go + PostgreSQL + Redis + React）

```bash
# 1. 启动本地 PostgreSQL + Redis
make infra

# 2. 并行启动 Go 热重载 (Air) 与 React 开发服 (Vite)
make dev

# 3. 运行前后端单元测试
make test

# 4. 打包前端并编译为 Go 单二进制文件 (输出至 ./bin/app)
make build
```

## 目录约定

- `backend/`：Go 后端（Gin + GORM + Casbin），认证逻辑收口在 `internal/auth/`
- `frontend/`：React 前端（Vite + TypeScript + Zustand + TanStack Query）
- `AGENTS.md`：给 AI 编程工具看的开发规范与新增模块指南

---

## 扩展钩子（需要复杂功能时去哪抄作业）

当新项目超出极简底座范围时，按需参考以下仓库或组件，不要直接把它们塞回本模板：

| 扩展需求 | 推荐参考仓库 / 方案 | 接入建议 |
| :--- | :--- | :--- |
| **重型 B 端交互**（多标签页缓存、复杂表格/表单、后端驱动动态路由） | `d3george/slash-admin` | 参考其路由守卫、KeepAlive 标签页与 Ant Design 布局封装 |
| **现代极简 SaaS UI**（Tailwind + shadcn/ui 组件风格） | `satnaing/shadcn-admin` | 直接复用其侧边栏布局、命令面板与通用数据表样式 |
| **企业级 Go 后端规范**（操作审计日志、Swagger、复杂 Casbin 规则） | `LyricTian/gin-admin` | 只抄它的 RBAC 表结构细节、Casbin 同步逻辑与审计中间件，无需照搬 Wire 分层 |
| **AI / Personal Agent 能力**（多模型路由、Tool Calling、记忆管理） | `deosiree/tinycode` / `the-pocket/PocketFlow` | 在 `backend/internal/` 下单独新增 `agent/` 模块，前端通过 SSE 接入流式输出 |
| **异步任务与定时调度**（邮件发送、数据抓取、定时对账） | `hibiken/asynq` | 直接复用本项目已有的 Redis，无需额外引入 RabbitMQ/Kafka |
| **实时推送 / 高频行情**（如金融盯盘、在线协作） | `gorilla/websocket` / `centrifugal/centrifugo` | 轻量场景直接用 `gorilla/websocket`；高并发广播场景外挂 `Centrifugo` |
| **第三方登录 / OAuth2**（GitHub、Google、微信登录） | `markbates/goth` | 在 `internal/auth/` 下扩展 OAuth 回调，最终统一调用 `Provider.Issue()` 签发登录态 |
| **极速验证 / 跳过手写后端**（个人小工具、MVP 验证） | `pocketbase/pocketbase` | 若不需要自定义多租户 RBAC，可直接改用 PocketBase 替代整个 Go 后端 |

## 冷启动新项目 Checklist

1. 点击 GitHub `Use this template` 创建新仓库
2. 全局替换 `go.mod` 模块名与 `docker-compose.yml` 中的容器/数据库名
3. 配置 `.env`（选择 `AUTH_MODE=jwt` 或 `session`）
4. 按 `AGENTS.md` 规范，结合业务 Schema 蓝图开始开发
