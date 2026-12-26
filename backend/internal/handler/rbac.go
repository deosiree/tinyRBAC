package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"tinyrbac/internal/middleware"
	"tinyrbac/internal/service"
)

type RBACHandler struct {
	rbacSvc *service.RBACService
}

func NewRBACHandler(rbacSvc *service.RBACService) *RBACHandler {
	return &RBACHandler{rbacSvc: rbacSvc}
}

type createUserRequest struct {
	Username string   `json:"username" binding:"required,min=2,max=64"`
	Password string   `json:"password" binding:"required,min=6,max=64"`
	Nickname string   `json:"nickname" binding:"max=64"`
	Email    string   `json:"email" binding:"omitempty,email"`
	Status   int8     `json:"status"`
	RoleIDs  []uint64 `json:"role_ids"`
}

type updateUserRequest struct {
	Nickname string   `json:"nickname" binding:"max=64"`
	Email    string   `json:"email" binding:"omitempty,email"`
	Password string   `json:"password" binding:"omitempty,min=6,max=64"`
	Status   int8     `json:"status" binding:"oneof=1 2"`
	RoleIDs  []uint64 `json:"role_ids"`
}

// ListUsers GET /api/users
func (h *RBACHandler) ListUsers(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	users, err := h.rbacSvc.ListUsers(c.Request.Context(), tenantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "list users failed", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": users})
}

// CreateUser POST /api/users
func (h *RBACHandler) CreateUser(c *gin.Context) {
	var req createUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": http.StatusBadRequest, "message": err.Error(), "data": nil})
		return
	}

	tenantID := middleware.GetTenantID(c)
	user, err := h.rbacSvc.CreateUser(c.Request.Context(), tenantID, service.CreateUserInput{
		Username: req.Username,
		Password: req.Password,
		Nickname: req.Nickname,
		Email:    req.Email,
		Status:   req.Status,
		RoleIDs:  req.RoleIDs,
	})
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, service.ErrUsernameExists) {
			status = http.StatusConflict
		}
		c.JSON(status, gin.H{"code": status, "message": err.Error(), "data": nil})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"code": 0, "message": "ok", "data": user})
}

// UpdateUser PUT /api/users/:id
func (h *RBACHandler) UpdateUser(c *gin.Context) {
	userID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": http.StatusBadRequest, "message": "invalid user id", "data": nil})
		return
	}

	var req updateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": http.StatusBadRequest, "message": err.Error(), "data": nil})
		return
	}

	tenantID := middleware.GetTenantID(c)
	user, err := h.rbacSvc.UpdateUser(c.Request.Context(), tenantID, userID, service.UpdateUserInput{
		Nickname: req.Nickname,
		Email:    req.Email,
		Password: req.Password,
		Status:   req.Status,
		RoleIDs:  req.RoleIDs,
	})
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, service.ErrUserNotFound) {
			status = http.StatusNotFound
		}
		c.JSON(status, gin.H{"code": status, "message": err.Error(), "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": user})
}

// DeleteUser DELETE /api/users/:id
func (h *RBACHandler) DeleteUser(c *gin.Context) {
	userID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": http.StatusBadRequest, "message": "invalid user id", "data": nil})
		return
	}

	id, ok := middleware.GetIdentity(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"code": http.StatusUnauthorized, "message": "unauthenticated", "data": nil})
		return
	}

	if err := h.rbacSvc.DeleteUser(c.Request.Context(), id.TenantID, id.UserID, userID); err != nil {
		status := http.StatusInternalServerError
		switch {
		case errors.Is(err, service.ErrCannotDeleteSelf):
			status = http.StatusBadRequest
		case errors.Is(err, service.ErrUserNotFound):
			status = http.StatusNotFound
		}
		c.JSON(status, gin.H{"code": status, "message": err.Error(), "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": nil})
}

// ListRoles GET /api/roles
func (h *RBACHandler) ListRoles(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	roles, err := h.rbacSvc.ListRoles(c.Request.Context(), tenantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "list roles failed", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": roles})
}

// ListMenuTree GET /api/menus/tree
func (h *RBACHandler) ListMenuTree(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	tree, err := h.rbacSvc.ListMenuTree(c.Request.Context(), tenantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": http.StatusInternalServerError, "message": "list menus failed", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 0, "message": "ok", "data": tree})
}
