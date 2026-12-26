# AGENTS.md — tinyRBAC 开发规范

本文件用于约束 AI 编程工具在 `tinyRBAC` 仓库中的代码风格与架构边界，保持项目极简、易维护。

## 1. 核心架构原则

- **Monorepo 结构**：`backend/`（Go + Gin + GORM + Casbin）与 `frontend/`（React + Vite + TypeScript + Zustand + TanStack Query）。
- **做减法**：不引入 Wire 等重型依赖注入框架，不写无意义的接口包装；单二进制部署依赖 `backend/web/embed.go`。
- **三层后端**：严格遵循 `handler -> service -> model`，不要额外拆分 `dal` / `biz` / `dto` 多层套娃。

## 2. 后端规范（Go）

- **认证解耦**：业务逻辑与中间件只依赖 `internal/auth.Provider` 接口，严禁在业务 Handler 中硬编码 JWT 或 Cookie-Session 解析逻辑。
- **多租户隔离**：所有业务表必须包含 `tenant_id` 字段；查询与写入必须从请求上下文读取 `tenant_id` 并通过 GORM Scope 强制过滤，防止跨租户越权。
- **权限拦截**：接口级鉴权统一在 `internal/middleware/` 中通过 Casbin `(tenant, role, resource, action)` 处理。
- **统一响应**：所有 HTTP 接口返回统一的 JSON 结构 `{ "code": 0, "message": "ok", "data": ... }`。

## 3. 前端规范（React）

- **请求封装**：统一使用 `src/api/` 下的客户端（已开启 `withCredentials: true` 并自动附带 `Bearer` Token），兼容双认证模式。
- **状态分层**：服务端数据统一用 `TanStack Query` 管理；全局登录态、当前租户和动态菜单存放在 `Zustand`。
- **权限控制**：页面按钮与局部区块统一使用 `<Can code="module:action">` 组件包裹。

## 4. 新增业务模块的标准步骤

每次新增一个业务模块（例如 `order`），按以下顺序改动文件：

1. `backend/internal/model/order.go`：定义 GORM 结构体（必须带 `TenantID` 字段）。
2. `backend/internal/service/order.go`：编写核心业务逻辑与带租户隔离的数据库操作。
3. `backend/internal/handler/order.go`：编写参数校验与 HTTP 处理函数，并在路由入口注册。
4. `frontend/src/api/order.ts`：定义与后端结构体对齐的 TypeScript 类型及请求函数。
5. `frontend/src/pages/order/`：编写页面组件并配置对应菜单权限码。
