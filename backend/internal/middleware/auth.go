package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"tinyrbac/internal/auth"
)

const (
	ContextKeyIdentity = "auth_identity"
	ContextKeyTenantID = "tenant_id"
)

// Auth 校验登录态并将 Identity 与 TenantID 注入 Gin 上下文。
func Auth(provider auth.Provider) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := provider.Verify(c.Request.Context(), c.Request)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"code":    http.StatusUnauthorized,
				"message": err.Error(),
				"data":    nil,
			})
			return
		}

		c.Set(ContextKeyIdentity, id)
		c.Set(ContextKeyTenantID, id.TenantID)
		c.Next()
	}
}

// GetIdentity 从上下文提取当前登录用户身份。
func GetIdentity(c *gin.Context) (*auth.Identity, bool) {
	v, exists := c.Get(ContextKeyIdentity)
	if !exists {
		return nil, false
	}
	id, ok := v.(*auth.Identity)
	return id, ok
}

// GetTenantID 从上下文提取当前请求的租户 ID。
func GetTenantID(c *gin.Context) uint64 {
	if v, exists := c.Get(ContextKeyTenantID); exists {
		if tid, ok := v.(uint64); ok {
			return tid
		}
	}
	return 0
}
