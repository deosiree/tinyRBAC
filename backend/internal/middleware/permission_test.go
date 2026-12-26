package middleware

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"tinyrbac/internal/auth"
)

type stubChecker struct {
	allowed map[string]bool
}

func (s stubChecker) HasPermission(_ context.Context, _ uint64, _ []uint64, code string) (bool, error) {
	return s.allowed[code], nil
}

func TestRequirePermission(t *testing.T) {
	gin.SetMode(gin.TestMode)
	checker := stubChecker{allowed: map[string]bool{"user:list": true}}

	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Set(ContextKeyIdentity, &auth.Identity{UserID: 1, TenantID: 1, RoleIDs: []uint64{1}})
		c.Next()
	})
	r.GET("/users", RequirePermission(checker, "user:list"), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	r.GET("/roles", RequirePermission(checker, "role:list"), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w1 := httptest.NewRecorder()
	r.ServeHTTP(w1, httptest.NewRequest(http.MethodGet, "/users", nil))
	if w1.Code != http.StatusOK {
		t.Fatalf("expected 200 for allowed permission, got %d", w1.Code)
	}

	w2 := httptest.NewRecorder()
	r.ServeHTTP(w2, httptest.NewRequest(http.MethodGet, "/roles", nil))
	if w2.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for missing permission, got %d", w2.Code)
	}
}
