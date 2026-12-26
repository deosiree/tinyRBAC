package middleware

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
)

// PermissionChecker 抽象权限校验能力，方便测试与解耦。
type PermissionChecker interface {
	HasPermission(ctx context.Context, tenantID uint64, roleIDs []uint64, code string) (bool, error)
}

// RequirePermission 校验当前登录用户是否具备指定权限码，无权返回 403。
func RequirePermission(checker PermissionChecker, code string) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, ok := GetIdentity(c)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"code":    http.StatusUnauthorized,
				"message": "unauthenticated",
				"data":    nil,
			})
			return
		}

		allowed, err := checker.HasPermission(c.Request.Context(), id.TenantID, id.RoleIDs, code)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
				"code":    http.StatusInternalServerError,
				"message": "permission check failed",
				"data":    nil,
			})
			return
		}
		if !allowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"code":    http.StatusForbidden,
				"message": "forbidden: missing permission " + code,
				"data":    nil,
			})
			return
		}

		c.Next()
	}
}
