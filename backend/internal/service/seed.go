package service

import (
	"errors"
	"log"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"tinyrbac/internal/model"
)

// Seed 幂等初始化默认租户（default）、超级管理员（admin / admin123）及基础系统菜单。
func Seed(db *gorm.DB) error {
	var tenant model.Tenant
	err := db.Where("code = ?", "default").First(&tenant).Error
	if err == nil {
		return nil // 已初始化过，直接跳过
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	return db.Transaction(func(tx *gorm.DB) error {
		tenant = model.Tenant{
			Name:   "默认租户",
			Code:   "default",
			Status: model.StatusEnabled,
		}
		if err := tx.Create(&tenant).Error; err != nil {
			return err
		}

		role := model.Role{
			TenantID:    tenant.ID,
			Name:        "超级管理员",
			Code:        "admin",
			Description: "默认租户超级管理员",
			Status:      model.StatusEnabled,
		}
		if err := tx.Create(&role).Error; err != nil {
			return err
		}

		hash, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		user := model.User{
			TenantID:     tenant.ID,
			Username:     "admin",
			PasswordHash: string(hash),
			Nickname:     "系统管理员",
			Email:        "admin@example.com",
			Status:       model.StatusEnabled,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		if err := tx.Create(&model.UserRole{UserID: user.ID, RoleID: role.ID}).Error; err != nil {
			return err
		}

		// 创建基础菜单：仪表盘 + 系统管理目录及其子菜单
		dashboard := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    0,
			Name:        "仪表盘",
			Path:        "/dashboard",
			Component:   "dashboard/index",
			Icon:        "LayoutDashboard",
			Permission:  "dashboard:view",
			Type:        model.MenuTypeMenu,
			Sort:        1,
			Visible:     true,
		}
		sysDir := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    0,
			Name:        "系统管理",
			Path:        "/system",
			Icon:        "Settings",
			Type:        model.MenuTypeDir,
			Sort:        2,
			Visible:     true,
		}
		if err := tx.Create(&dashboard).Error; err != nil {
			return err
		}
		if err := tx.Create(&sysDir).Error; err != nil {
			return err
		}

		subMenus := []model.Menu{
			{
				TenantModel: model.TenantModel{TenantID: tenant.ID},
				ParentID:    sysDir.ID,
				Name:        "用户管理",
				Path:        "/system/users",
				Component:   "system/users/index",
				Icon:        "Users",
				Permission:  "user:list",
				Type:        model.MenuTypeMenu,
				Sort:        1,
				Visible:     true,
			},
			{
				TenantModel: model.TenantModel{TenantID: tenant.ID},
				ParentID:    sysDir.ID,
				Name:        "角色管理",
				Path:        "/system/roles",
				Component:   "system/roles/index",
				Icon:        "Shield",
				Permission:  "role:list",
				Type:        model.MenuTypeMenu,
				Sort:        2,
				Visible:     true,
			},
			{
				TenantModel: model.TenantModel{TenantID: tenant.ID},
				ParentID:    sysDir.ID,
				Name:        "菜单管理",
				Path:        "/system/menus",
				Component:   "system/menus/index",
				Icon:        "Menu",
				Permission:  "menu:list",
				Type:        model.MenuTypeMenu,
				Sort:        3,
				Visible:     true,
			},
		}
		if err := tx.Create(&subMenus).Error; err != nil {
			return err
		}

		allMenuIDs := []uint64{dashboard.ID, sysDir.ID}
		for _, m := range subMenus {
			allMenuIDs = append(allMenuIDs, m.ID)
		}
		roleMenus := make([]model.RoleMenu, 0, len(allMenuIDs))
		for _, mid := range allMenuIDs {
			roleMenus = append(roleMenus, model.RoleMenu{RoleID: role.ID, MenuID: mid})
		}
		if err := tx.Create(&roleMenus).Error; err != nil {
			return err
		}

		log.Println("seed completed: tenant=default, user=admin, password=admin123")
		return nil
	})
}
