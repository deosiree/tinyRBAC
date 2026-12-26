package model

import (
	"time"

	"gorm.io/gorm"
)

// BaseModel 提供通用主键、时间戳与软删除字段。
type BaseModel struct {
	ID        uint64         `gorm:"primaryKey;autoIncrement" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// TenantModel 供所有需要多租户隔离的业务表嵌入。
type TenantModel struct {
	BaseModel
	TenantID uint64 `gorm:"not null;index" json:"tenant_id"`
}

// ScopeTenant 强制按 tenant_id 过滤，防止跨租户越权查询或更新。
func ScopeTenant(tenantID uint64) func(db *gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		return db.Where("tenant_id = ?", tenantID)
	}
}
