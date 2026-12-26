package service

import (
	"context"
	"errors"
	"strings"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"tinyrbac/internal/model"
)

var (
	ErrUserNotFound       = errors.New("user not found")
	ErrUsernameExists     = errors.New("username already exists")
	ErrCannotDeleteSelf   = errors.New("cannot delete current login user")
)

type CreateUserInput struct {
	Username string
	Password string
	Nickname string
	Email    string
	Status   int8
	RoleIDs  []uint64
}

type UpdateUserInput struct {
	Nickname string
	Email    string
	Password string
	Status   int8
	RoleIDs  []uint64
}

type RBACService struct {
	db *gorm.DB
}

func NewRBACService(db *gorm.DB) *RBACService {
	return &RBACService{db: db}
}

// HasPermission 校验指定租户下的角色集合是否拥有某个权限码。
func (s *RBACService) HasPermission(ctx context.Context, tenantID uint64, roleIDs []uint64, code string) (bool, error) {
	if len(roleIDs) == 0 || code == "" {
		return false, nil
	}
	var count int64
	err := s.db.WithContext(ctx).
		Table("menus").
		Joins("INNER JOIN role_menus rm ON rm.menu_id = menus.id").
		Where("menus.tenant_id = ? AND menus.deleted_at IS NULL AND menus.permission = ? AND rm.role_id IN ?", tenantID, code, roleIDs).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// ListUsers 查询当前租户下的用户列表（预加载角色）。
func (s *RBACService) ListUsers(ctx context.Context, tenantID uint64) ([]model.User, error) {
	var users []model.User
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		Preload("Roles", "status = ?", model.StatusEnabled).
		Order("id ASC").
		Find(&users).Error
	return users, err
}

// CreateUser 在当前租户下创建用户并绑定角色。
func (s *RBACService) CreateUser(ctx context.Context, tenantID uint64, in CreateUserInput) (*model.User, error) {
	username := strings.TrimSpace(in.Username)
	var exists int64
	if err := s.db.WithContext(ctx).
		Model(&model.User{}).
		Scopes(model.ScopeTenant(tenantID)).
		Where("username = ?", username).
		Count(&exists).Error; err != nil {
		return nil, err
	}
	if exists > 0 {
		return nil, ErrUsernameExists
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	status := in.Status
	if status == 0 {
		status = model.StatusEnabled
	}

	user := model.User{
		TenantID:     tenantID,
		Username:     username,
		PasswordHash: string(hash),
		Nickname:     strings.TrimSpace(in.Nickname),
		Email:        strings.TrimSpace(in.Email),
		Status:       status,
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		return s.replaceUserRoles(tx, tenantID, user.ID, in.RoleIDs)
	})
	if err != nil {
		return nil, err
	}

	if err := s.db.WithContext(ctx).Preload("Roles", "status = ?", model.StatusEnabled).First(&user, user.ID).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// UpdateUser 更新当前租户下的用户资料、状态与角色绑定。
func (s *RBACService) UpdateUser(ctx context.Context, tenantID, userID uint64, in UpdateUserInput) (*model.User, error) {
	var user model.User
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		First(&user, userID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	updates := map[string]any{
		"nickname": strings.TrimSpace(in.Nickname),
		"email":    strings.TrimSpace(in.Email),
		"status":   in.Status,
	}
	if strings.TrimSpace(in.Password) != "" {
		hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
		if err != nil {
			return nil, err
		}
		updates["password_hash"] = string(hash)
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&user).Updates(updates).Error; err != nil {
			return err
		}
		return s.replaceUserRoles(tx, tenantID, user.ID, in.RoleIDs)
	})
	if err != nil {
		return nil, err
	}

	if err := s.db.WithContext(ctx).Preload("Roles", "status = ?", model.StatusEnabled).First(&user, user.ID).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// DeleteUser 软删除当前租户下的指定用户（禁止删除当前登录用户自身）。
func (s *RBACService) DeleteUser(ctx context.Context, tenantID, operatorID, userID uint64) error {
	if operatorID == userID {
		return ErrCannotDeleteSelf
	}
	res := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		Delete(&model.User{}, userID)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrUserNotFound
	}
	return nil
}

func (s *RBACService) replaceUserRoles(tx *gorm.DB, tenantID, userID uint64, roleIDs []uint64) error {
	if err := tx.Where("user_id = ?", userID).Delete(&model.UserRole{}).Error; err != nil {
		return err
	}
	if len(roleIDs) == 0 {
		return nil
	}
	// 仅允许绑定当前租户下存在的角色
	var validIDs []uint64
	if err := tx.Model(&model.Role{}).
		Scopes(model.ScopeTenant(tenantID)).
		Where("id IN ?", roleIDs).
		Pluck("id", &validIDs).Error; err != nil {
		return err
	}
	if len(validIDs) == 0 {
		return nil
	}
	rows := make([]model.UserRole, 0, len(validIDs))
	for _, rid := range validIDs {
		rows = append(rows, model.UserRole{UserID: userID, RoleID: rid})
	}
	return tx.Create(&rows).Error
}

// ListRoles 查询当前租户下的角色列表（预加载菜单/权限点）。
func (s *RBACService) ListRoles(ctx context.Context, tenantID uint64) ([]model.Role, error) {
	var roles []model.Role
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		Preload("Menus").
		Order("id ASC").
		Find(&roles).Error
	return roles, err
}

// ListMenuTree 查询当前租户下的完整菜单与按钮权限树。
func (s *RBACService) ListMenuTree(ctx context.Context, tenantID uint64) ([]*MenuNode, error) {
	var menus []model.Menu
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		Order("sort ASC, id ASC").
		Find(&menus).Error
	if err != nil {
		return nil, err
	}
	return buildMenuTree(menus), nil
}
