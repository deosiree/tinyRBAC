package auth

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

type SessionProvider struct {
	cookieName string
	ttl        time.Duration
	secure     bool
	rdb        *redis.Client
}

func NewSessionProvider(cookieName string, ttl time.Duration, secure bool, rdb *redis.Client) *SessionProvider {
	return &SessionProvider{
		cookieName: cookieName,
		ttl:        ttl,
		secure:     secure,
		rdb:        rdb,
	}
}

func (p *SessionProvider) Issue(ctx context.Context, w http.ResponseWriter, id Identity) (map[string]any, error) {
	sid := uuid.NewString()
	payload, err := json.Marshal(id)
	if err != nil {
		return nil, err
	}

	if err := p.rdb.Set(ctx, p.sessionKey(sid), payload, p.ttl).Err(); err != nil {
		return nil, err
	}

	http.SetCookie(w, &http.Cookie{
		Name:     p.cookieName,
		Value:    sid,
		Path:     "/",
		MaxAge:   int(p.ttl.Seconds()),
		HttpOnly: true,
		Secure:   p.secure,
		SameSite: http.SameSiteLaxMode,
	})

	return map[string]any{
		"auth_mode":  "session",
		"expires_in": int64(p.ttl.Seconds()),
	}, nil
}

func (p *SessionProvider) Verify(ctx context.Context, r *http.Request) (*Identity, error) {
	cookie, err := r.Cookie(p.cookieName)
	if err != nil || cookie.Value == "" {
		return nil, ErrUnauthenticated
	}

	raw, err := p.rdb.Get(ctx, p.sessionKey(cookie.Value)).Bytes()
	if errors.Is(err, redis.Nil) {
		return nil, ErrUnauthenticated
	}
	if err != nil {
		return nil, err
	}

	var id Identity
	if err := json.Unmarshal(raw, &id); err != nil {
		return nil, ErrUnauthenticated
	}
	return &id, nil
}

func (p *SessionProvider) Revoke(ctx context.Context, w http.ResponseWriter, r *http.Request) error {
	if cookie, err := r.Cookie(p.cookieName); err == nil && cookie.Value != "" {
		_ = p.rdb.Del(ctx, p.sessionKey(cookie.Value)).Err()
	}

	http.SetCookie(w, &http.Cookie{
		Name:     p.cookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   p.secure,
		SameSite: http.SameSiteLaxMode,
	})
	return nil
}

func (p *SessionProvider) sessionKey(sid string) string {
	return "auth:session:" + sid
}
