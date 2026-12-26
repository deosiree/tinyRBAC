package model

import "gorm.io/gorm"

const (
	StatusDisabled int8 = 0
	StatusEnabled  int8 = 1

	MenuTypeDir    int8 = 1 // 目录
	MenuTypeMenu   int8 = 2 // 菜单页面
	MenuTypeButton int8 = 3 // 按钮/接口权限点
)

// Tenant 租户表（顶层隔离单位，不嵌入 TenantModel）。
type Tenant struct {
	BaseModel
	Name   string `gorm:"size:100;not null" json:"name"`
	Code   string `gorm:"size:64;not null;uniqueIndex" json:"code"`
	Status int8   `gorm:"not null;default:1" json:"status"`
}

// User 用户表（同一租户下用户名唯一）。
type User struct {
	BaseModel
	TenantID     uint64 `gorm:"not null;index;uniqueIndex:idx_tenant_username" json:"tenant_id"`
	Username     string `gorm:"size:64;not null;uniqueIndex:idx_tenant_username" json:"username"`
	PasswordHash string `gorm:"size:255;not null" json:"-"`
	Nickname     string `gorm:"size:64" json:"nickname"`
	Email        string `gorm:"size:128;index" json:"email"`
	Status       int8   `gorm:"not null;default:1" json:"status"`
	Roles        []Role `gorm:"many2many:user_roles;" json:"roles,omitempty"`
}

// Role 角色表（同一租户下角色编码唯一）。
type Role struct {
	BaseModel
	TenantID    uint64 `gorm:"not null;index;uniqueIndex:idx_tenant_role_code" json:"tenant_id"`
	Name        string `gorm:"size:64;not null" json:"name"`
	Code        string `gorm:"size:64;not null;uniqueIndex:idx_tenant_role_code" json:"code"`
	Description string `gorm:"size:255" json:"description"`
	Status      int8   `gorm:"not null;default:1" json:"status"`
	Menus       []Menu `gorm:"many2many:role_menus;" json:"menus,omitempty"`
}

// Menu 菜单与权限点表（支持树形结构与按钮级权限码）。
type Menu struct {
	TenantModel
	ParentID   uint64 `gorm:"not null;default:0;index" json:"parent_id"`
	Name       string `gorm:"size:64;not null" json:"name"`
	Path       string `gorm:"size:255" json:"path"`
	Component  string `gorm:"size:255" json:"component"`
	Icon       string `gorm:"size:64" json:"icon"`
	Permission string `gorm:"size:100;index" json:"permission"` // 如 user:add, role:list
	Type       int8   `gorm:"not null;default:2" json:"type"`   // 1:目录 2:菜单 3:按钮
	Sort       int    `gorm:"not null;default:0" json:"sort"`
	Visible    bool   `gorm:"not null;default:true" json:"visible"`
}

// UserRole 用户-角色关联表。
type UserRole struct {
	UserID uint64 `gorm:"primaryKey" json:"user_id"`
	RoleID uint64 `gorm:"primaryKey" json:"role_id"`
}

// RoleMenu 角色-菜单关联表。
type RoleMenu struct {
	RoleID uint64 `gorm:"primaryKey" json:"role_id"`
	MenuID uint64 `gorm:"primaryKey" json:"menu_id"`
}

// AutoMigrate 自动迁移核心 RBAC 表结构。
func AutoMigrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&Tenant{},
		&User{},
		&Role{},
		&Menu{},
		&UserRole{},
		&RoleMenu{},
	)
}
