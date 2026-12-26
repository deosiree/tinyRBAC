package service

import (
	"errors"
	"log"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"tinyrbac/internal/model"
)

// Seed 幂等初始化默认租户（default：admin/editor/viewer）与示例租户（acme：acme_admin）。
func Seed(db *gorm.DB) error {
	if err := seedDefaultTenant(db); err != nil {
		return err
	}
	return seedAcmeTenant(db)
}

func seedDefaultTenant(db *gorm.DB) error {
	var tenant model.Tenant
	err := db.Where("code = ?", "default").First(&tenant).Error
	if err == nil {
		return nil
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

		adminRole := model.Role{TenantID: tenant.ID, Name: "超级管理员", Code: "admin", Description: "全部菜单与按钮权限", Status: model.StatusEnabled}
		editorRole := model.Role{TenantID: tenant.ID, Name: "运营编辑", Code: "editor", Description: "仪表盘与用户管理读写权限", Status: model.StatusEnabled}
		viewerRole := model.Role{TenantID: tenant.ID, Name: "只读访客", Code: "viewer", Description: "仅可查看仪表盘", Status: model.StatusEnabled}
		for _, r := range []*model.Role{&adminRole, &editorRole, &viewerRole} {
			if err := tx.Create(r).Error; err != nil {
				return err
			}
		}

		dashboard := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    0, Name: "仪表盘", Path: "/dashboard", Component: "dashboard/index",
			Icon: "LayoutDashboard", Permission: "dashboard:view", Type: model.MenuTypeMenu, Sort: 1, Visible: true,
		}
		sysDir := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    0, Name: "系统管理", Path: "/system",
			Icon: "Settings", Type: model.MenuTypeDir, Sort: 2, Visible: true,
		}
		if err := tx.Create(&dashboard).Error; err != nil {
			return err
		}
		if err := tx.Create(&sysDir).Error; err != nil {
			return err
		}

		userMenu := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    sysDir.ID, Name: "用户管理", Path: "/system/users", Component: "system/users/index",
			Icon: "Users", Permission: "user:list", Type: model.MenuTypeMenu, Sort: 1, Visible: true,
		}
		roleMenu := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    sysDir.ID, Name: "角色管理", Path: "/system/roles", Component: "system/roles/index",
			Icon: "Shield", Permission: "role:list", Type: model.MenuTypeMenu, Sort: 2, Visible: true,
		}
		menuMenu := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    sysDir.ID, Name: "菜单管理", Path: "/system/menus", Component: "system/menus/index",
			Icon: "Menu", Permission: "menu:list", Type: model.MenuTypeMenu, Sort: 3, Visible: true,
		}
		for _, m := range []*model.Menu{&userMenu, &roleMenu, &menuMenu} {
			if err := tx.Create(m).Error; err != nil {
				return err
			}
		}

		btnUserCreate := model.Menu{TenantModel: model.TenantModel{TenantID: tenant.ID}, ParentID: userMenu.ID, Name: "新增用户", Permission: "user:create", Type: model.MenuTypeButton, Sort: 1, Visible: false}
		btnUserEdit := model.Menu{TenantModel: model.TenantModel{TenantID: tenant.ID}, ParentID: userMenu.ID, Name: "编辑用户", Permission: "user:edit", Type: model.MenuTypeButton, Sort: 2, Visible: false}
		btnUserDelete := model.Menu{TenantModel: model.TenantModel{TenantID: tenant.ID}, ParentID: userMenu.ID, Name: "删除用户", Permission: "user:delete", Type: model.MenuTypeButton, Sort: 3, Visible: false}
		btnRoleAssign := model.Menu{TenantModel: model.TenantModel{TenantID: tenant.ID}, ParentID: roleMenu.ID, Name: "分配权限", Permission: "role:assign", Type: model.MenuTypeButton, Sort: 1, Visible: false}
		for _, b := range []*model.Menu{&btnUserCreate, &btnUserEdit, &btnUserDelete, &btnRoleAssign} {
			if err := tx.Create(b).Error; err != nil {
				return err
			}
		}

		bindMenus := func(roleID uint64, menuIDs []uint64) error {
			rows := make([]model.RoleMenu, 0, len(menuIDs))
			for _, mid := range menuIDs {
				rows = append(rows, model.RoleMenu{RoleID: roleID, MenuID: mid})
			}
			return tx.Create(&rows).Error
		}
		if err := bindMenus(adminRole.ID, []uint64{
			dashboard.ID, sysDir.ID, userMenu.ID, roleMenu.ID, menuMenu.ID,
			btnUserCreate.ID, btnUserEdit.ID, btnUserDelete.ID, btnRoleAssign.ID,
		}); err != nil {
			return err
		}
		if err := bindMenus(editorRole.ID, []uint64{
			dashboard.ID, sysDir.ID, userMenu.ID, btnUserCreate.ID, btnUserEdit.ID,
		}); err != nil {
			return err
		}
		if err := bindMenus(viewerRole.ID, []uint64{dashboard.ID}); err != nil {
			return err
		}

		seedUsers := []struct {
			username, password, nickname, email string
			roleID                              uint64
		}{
			{"admin", "admin123", "系统管理员", "admin@example.com", adminRole.ID},
			{"editor", "editor123", "运营编辑", "editor@example.com", editorRole.ID},
			{"viewer", "viewer123", "只读访客", "viewer@example.com", viewerRole.ID},
		}
		for _, u := range seedUsers {
			hash, err := bcrypt.GenerateFromPassword([]byte(u.password), bcrypt.DefaultCost)
			if err != nil {
				return err
			}
			user := model.User{
				TenantID: tenant.ID, Username: u.username, PasswordHash: string(hash),
				Nickname: u.nickname, Email: u.email, Status: model.StatusEnabled,
			}
			if err := tx.Create(&user).Error; err != nil {
				return err
			}
			if err := tx.Create(&model.UserRole{UserID: user.ID, RoleID: u.roleID}).Error; err != nil {
				return err
			}
		}

		log.Println("seed completed: tenant=default (admin/admin123, editor/editor123, viewer/viewer123)")
		return nil
	})
}

func seedAcmeTenant(db *gorm.DB) error {
	var tenant model.Tenant
	err := db.Where("code = ?", "acme").First(&tenant).Error
	if err == nil {
		return nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	return db.Transaction(func(tx *gorm.DB) error {
		tenant = model.Tenant{Name: "Acme 示例租户", Code: "acme", Status: model.StatusEnabled}
		if err := tx.Create(&tenant).Error; err != nil {
			return err
		}
		role := model.Role{TenantID: tenant.ID, Name: "租户管理员", Code: "admin", Description: "Acme 租户管理员", Status: model.StatusEnabled}
		if err := tx.Create(&role).Error; err != nil {
			return err
		}
		dashboard := model.Menu{
			TenantModel: model.TenantModel{TenantID: tenant.ID},
			ParentID:    0, Name: "Acme 仪表盘", Path: "/dashboard", Component: "dashboard/index",
			Icon: "LayoutDashboard", Permission: "dashboard:view", Type: model.MenuTypeMenu, Sort: 1, Visible: true,
		}
		if err := tx.Create(&dashboard).Error; err != nil {
			return err
		}
		if err := tx.Create(&model.RoleMenu{RoleID: role.ID, MenuID: dashboard.ID}).Error; err != nil {
			return err
		}
		hash, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		user := model.User{
			TenantID: tenant.ID, Username: "acme_admin", PasswordHash: string(hash),
			Nickname: "Acme 管理员", Email: "admin@acme.test", Status: model.StatusEnabled,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		if err := tx.Create(&model.UserRole{UserID: user.ID, RoleID: role.ID}).Error; err != nil {
			return err
		}
		log.Println("seed completed: tenant=acme (acme_admin/admin123)")
		return nil
	})
}
