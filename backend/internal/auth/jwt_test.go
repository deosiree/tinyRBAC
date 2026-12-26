package auth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestJWTProvider_IssueAndVerify(t *testing.T) {
	p := NewJWTProvider("unit-test-secret", time.Hour, nil)
	ctx := context.Background()
	rec := httptest.NewRecorder()

	origin := Identity{UserID: 42, TenantID: 7, RoleIDs: []uint64{1, 3}}
	cred, err := p.Issue(ctx, rec, origin)
	if err != nil {
		t.Fatalf("Issue() error = %v", err)
	}

	token, ok := cred["access_token"].(string)
	if !ok || token == "" {
		t.Fatalf("expected non-empty access_token, got %v", cred["access_token"])
	}

	req := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	got, err := p.Verify(ctx, req)
	if err != nil {
		t.Fatalf("Verify() error = %v", err)
	}
	if got.UserID != origin.UserID || got.TenantID != origin.TenantID || len(got.RoleIDs) != 2 {
		t.Fatalf("Verify() identity mismatch: got %+v, want %+v", got, origin)
	}
}

func TestJWTProvider_VerifyFailures(t *testing.T) {
	p := NewJWTProvider("unit-test-secret", -time.Minute, nil)
	ctx := context.Background()

	// 1. 缺失 Authorization 头
	reqNoHeader := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	if _, err := p.Verify(ctx, reqNoHeader); !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("expected ErrUnauthenticated for missing header, got %v", err)
	}

	// 2. 格式错误的 Header
	reqBadHeader := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	reqBadHeader.Header.Set("Authorization", "Basic abc")
	if _, err := p.Verify(ctx, reqBadHeader); !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("expected ErrUnauthenticated for bad scheme, got %v", err)
	}

	// 3. 已过期的 Token
	cred, err := p.Issue(ctx, httptest.NewRecorder(), Identity{UserID: 1, TenantID: 1})
	if err != nil {
		t.Fatalf("Issue() error = %v", err)
	}
	reqExpired := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	reqExpired.Header.Set("Authorization", "Bearer "+cred["access_token"].(string))
	if _, err := p.Verify(ctx, reqExpired); !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("expected ErrUnauthenticated for expired token, got %v", err)
	}
}
