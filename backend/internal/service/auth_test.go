package service

import (
	"testing"

	"tinyrbac/internal/model"
)

func TestBuildMenuTree(t *testing.T) {
	menus := []model.Menu{
		{TenantModel: model.TenantModel{BaseModel: model.BaseModel{ID: 1}}, ParentID: 0, Name: "仪表盘", Path: "/dashboard", Type: model.MenuTypeMenu, Sort: 1},
		{TenantModel: model.TenantModel{BaseModel: model.BaseModel{ID: 2}}, ParentID: 0, Name: "系统管理", Path: "/system", Type: model.MenuTypeDir, Sort: 2},
		{TenantModel: model.TenantModel{BaseModel: model.BaseModel{ID: 3}}, ParentID: 2, Name: "用户管理", Path: "/system/users", Type: model.MenuTypeMenu, Sort: 1},
		{TenantModel: model.TenantModel{BaseModel: model.BaseModel{ID: 4}}, ParentID: 2, Name: "角色管理", Path: "/system/roles", Type: model.MenuTypeMenu, Sort: 2},
		{TenantModel: model.TenantModel{BaseModel: model.BaseModel{ID: 5}}, ParentID: 999, Name: "孤立菜单", Path: "/orphan", Type: model.MenuTypeMenu, Sort: 3},
	}

	tree := buildMenuTree(menus)
	if len(tree) != 3 {
		t.Fatalf("expected 3 root nodes (dashboard, system, orphan), got %d", len(tree))
	}
	if tree[0].Name != "仪表盘" || tree[1].Name != "系统管理" || tree[2].Name != "孤立菜单" {
		t.Fatalf("unexpected root order: %+v", tree)
	}
	if len(tree[1].Children) != 2 {
		t.Fatalf("expected 2 children under 系统管理, got %d", len(tree[1].Children))
	}
	if tree[1].Children[0].Name != "用户管理" || tree[1].Children[1].Name != "角色管理" {
		t.Fatalf("unexpected children under 系统管理: %+v", tree[1].Children)
	}
}
