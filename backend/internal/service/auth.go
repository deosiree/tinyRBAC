package service

import (
	"context"
	"errors"
	"sort"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"tinyrbac/internal/auth"
	"tinyrbac/internal/model"
)

var (
	ErrInvalidCredentials = errors.New("invalid tenant, username, or password")
	ErrAccountDisabled    = errors.New("tenant or user is disabled")
)

type MenuNode struct {
	ID         uint64      `json:"id"`
	ParentID   uint64      `json:"parent_id"`
	Name       string      `json:"name"`
	Path       string      `json:"path"`
	Component  string      `json:"component"`
	Icon       string      `json:"icon"`
	Permission string      `json:"permission"`
	Type       int8        `json:"type"`
	Sort       int         `json:"sort"`
	Visible    bool        `json:"visible"`
	Children   []*MenuNode `json:"children,omitempty"`
}

type AuthService struct {
	db *gorm.DB
}

func NewAuthService(db *gorm.DB) *AuthService {
	return &AuthService{db: db}
}

// Login 校验租户编码、用户名与密码，返回可用于签发凭证的 Identity。
func (s *AuthService) Login(ctx context.Context, tenantCode, username, password string) (*auth.Identity, *model.User, error) {
	var tenant model.Tenant
	if err := s.db.WithContext(ctx).Where("code = ?", tenantCode).First(&tenant).Error; err != nil {
		return nil, nil, ErrInvalidCredentials
	}
	if tenant.Status != model.StatusEnabled {
		return nil, nil, ErrAccountDisabled
	}

	var user model.User
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenant.ID)).
		Preload("Roles", "status = ?", model.StatusEnabled).
		Where("username = ?", username).
		First(&user).Error
	if err != nil {
		return nil, nil, ErrInvalidCredentials
	}
	if user.Status != model.StatusEnabled {
		return nil, nil, ErrAccountDisabled
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		return nil, nil, ErrInvalidCredentials
	}

	roleIDs := make([]uint64, 0, len(user.Roles))
	for _, r := range user.Roles {
		roleIDs = append(roleIDs, r.ID)
	}

	id := &auth.Identity{
		UserID:   user.ID,
		TenantID: tenant.ID,
		RoleIDs:  roleIDs,
	}
	return id, &user, nil
}

// GetUserProfile 获取当前登录用户详情（带租户隔离）。
func (s *AuthService) GetUserProfile(ctx context.Context, tenantID, userID uint64) (*model.User, error) {
	var user model.User
	err := s.db.WithContext(ctx).
		Scopes(model.ScopeTenant(tenantID)).
		Preload("Roles", "status = ?", model.StatusEnabled).
		First(&user, userID).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetUserMenus 根据用户角色查询当前租户下的动态菜单树与按钮权限码列表。
func (s *AuthService) GetUserMenus(ctx context.Context, tenantID uint64, roleIDs []uint64) ([]*MenuNode, []string, error) {
	if len(roleIDs) == 0 {
		return []*MenuNode{}, []string{}, nil
	}

	var menus []model.Menu
	err := s.db.WithContext(ctx).
		Table("menus").
		Select("DISTINCT menus.*").
		Joins("INNER JOIN role_menus rm ON rm.menu_id = menus.id").
		Where("menus.tenant_id = ? AND menus.deleted_at IS NULL AND rm.role_id IN ?", tenantID, roleIDs).
		Order("menus.sort ASC, menus.id ASC").
		Find(&menus).Error
	if err != nil {
		return nil, nil, err
	}

	permSet := make(map[string]struct{})
	perms := make([]string, 0)
	navMenus := make([]model.Menu, 0, len(menus))

	for _, m := range menus {
		if m.Permission != "" {
			if _, ok := permSet[m.Permission]; !ok {
				permSet[m.Permission] = struct{}{}
				perms = append(perms, m.Permission)
			}
		}
		if m.Type != model.MenuTypeButton {
			navMenus = append(navMenus, m)
		}
	}
	sort.Strings(perms)

	return buildMenuTree(navMenus), perms, nil
}

func buildMenuTree(menus []model.Menu) []*MenuNode {
	nodes := make(map[uint64]*MenuNode, len(menus))
	for _, m := range menus {
		nodes[m.ID] = &MenuNode{
			ID:         m.ID,
			ParentID:   m.ParentID,
			Name:       m.Name,
			Path:       m.Path,
			Component:  m.Component,
			Icon:       m.Icon,
			Permission: m.Permission,
			Type:       m.Type,
			Sort:       m.Sort,
			Visible:    m.Visible,
		}
	}

	roots := make([]*MenuNode, 0)
	for _, m := range menus {
		node := nodes[m.ID]
		if m.ParentID == 0 {
			roots = append(roots, node)
			continue
		}
		if parent, ok := nodes[m.ParentID]; ok {
			parent.Children = append(parent.Children, node)
		} else {
			roots = append(roots, node)
		}
	}
	return roots
}
