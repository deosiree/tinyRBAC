package auth

import (
	"context"
	"errors"
	"net/http"
)

var (
	ErrUnauthenticated = errors.New("unauthenticated")
	ErrTokenRevoked    = errors.New("token or session revoked")
)

// Identity 表示当前登录用户的核心身份上下文。
type Identity struct {
	UserID   uint64   `json:"user_id"`
	TenantID uint64   `json:"tenant_id"`
	RoleIDs  []uint64 `json:"role_ids"`
}

// Provider 抽象 JWT 与 Cookie-Session 两种认证策略。
type Provider interface {
	// Issue 登录成功后签发凭证：JWT 返回 token 字段，Session 写 Redis 并种 Cookie。
	Issue(ctx context.Context, w http.ResponseWriter, id Identity) (map[string]any, error)
	// Verify 从请求中校验并还原用户身份。
	Verify(ctx context.Context, r *http.Request) (*Identity, error)
	// Revoke 登出时吊销凭证。
	Revoke(ctx context.Context, w http.ResponseWriter, r *http.Request) error
}
