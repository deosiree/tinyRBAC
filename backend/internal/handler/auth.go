package handler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"tinyrbac/internal/auth"
	"tinyrbac/internal/middleware"
	"tinyrbac/internal/service"
)

type AuthHandler struct {
	authSvc  *service.AuthService
	provider auth.Provider
}

func NewAuthHandler(authSvc *service.AuthService, provider auth.Provider) *AuthHandler {
	return &AuthHandler{
		authSvc:  authSvc,
		provider: provider,
	}
}

type loginRequest struct {
	TenantCode string `json:"tenant_code" binding:"required"`
	Username   string `json:"username" binding:"required"`
	Password   string `json:"password" binding:"required"`
}

// Login POST /api/auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": http.StatusBadRequest, "message": err.Error(), "data": nil})
		return
	}

	id, user, err := h.authSvc.Login(c.Request.Context(), req.TenantCode, req.Username, req.Password)
	if err != nil {
		status := http.StatusUnauthorized
		if errors.Is(err, service.ErrAccountDisabled) {
			status = http.StatusForbidden
		}
		c.JSON(status, gin.H{"code": status, "message": err.Error(), "data": nil})
		return
	}

	cred, err := h.provider.Issue(c.Request.Context(), c.Writer, *id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "issue credential failed", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code":    0,
		"message": "ok",
		"data": gin.H{
			"credential": cred,
			"user":       user,
		},
	})
}

// Logout POST /api/auth/logout
func (h *AuthHandler) Logout(c *gin.Context) {
	if err := h.provider.Revoke(c.Request.Context(), c.Writer, c.Request); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "logout failed", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": nil})
}

// Me GET /api/me
func (h *AuthHandler) Me(c *gin.Context) {
	id, ok := middleware.GetIdentity(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"code": http.StatusUnauthorized, "message": "unauthenticated", "data": nil})
		return
	}

	user, err := h.authSvc.GetUserProfile(c.Request.Context(), id.TenantID, id.UserID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": http.StatusNotFound, "message": "user not found", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code":    0,
		"message": "ok",
		"data":    user,
	})
}

// Menus GET /api/menus
func (h *AuthHandler) Menus(c *gin.Context) {
	id, ok := middleware.GetIdentity(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"code": http.StatusUnauthorized, "message": "unauthenticated", "data": nil})
		return
	}

	menus, perms, err := h.authSvc.GetUserMenus(c.Request.Context(), id.TenantID, id.RoleIDs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "load menus failed", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code":    0,
		"message": "ok",
		"data": gin.H{
			"menus":       menus,
			"permissions": perms,
		},
	})
}
