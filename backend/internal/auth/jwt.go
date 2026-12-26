package auth

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

type jwtClaims struct {
	Identity
	jwt.RegisteredClaims
}

type JWTProvider struct {
	secret    []byte
	accessTTL time.Duration
	rdb       *redis.Client
}

func NewJWTProvider(secret string, accessTTL time.Duration, rdb *redis.Client) *JWTProvider {
	return &JWTProvider{
		secret:    []byte(secret),
		accessTTL: accessTTL,
		rdb:       rdb,
	}
}

func (p *JWTProvider) Issue(ctx context.Context, w http.ResponseWriter, id Identity) (map[string]any, error) {
	now := time.Now()
	jti := uuid.NewString()
	claims := jwtClaims{
		Identity: id,
		RegisteredClaims: jwt.RegisteredClaims{
			ID:        jti,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(p.accessTTL)),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString(p.secret)
	if err != nil {
		return nil, err
	}

	return map[string]any{
		"auth_mode":    "jwt",
		"access_token": signed,
		"token_type":   "Bearer",
		"expires_in":   int64(p.accessTTL.Seconds()),
	}, nil
}

func (p *JWTProvider) Verify(ctx context.Context, r *http.Request) (*Identity, error) {
	raw, err := extractBearerToken(r)
	if err != nil {
		return nil, err
	}

	claims, err := p.parseToken(raw)
	if err != nil {
		return nil, ErrUnauthenticated
	}

	if p.rdb != nil && claims.ID != "" {
		exists, err := p.rdb.Exists(ctx, p.blacklistKey(claims.ID)).Result()
		if err != nil {
			return nil, err
		}
		if exists > 0 {
			return nil, ErrTokenRevoked
		}
	}

	id := claims.Identity
	return &id, nil
}

func (p *JWTProvider) Revoke(ctx context.Context, w http.ResponseWriter, r *http.Request) error {
	raw, err := extractBearerToken(r)
	if err != nil {
		return nil
	}

	claims, err := p.parseToken(raw)
	if err != nil || claims.ID == "" || claims.ExpiresAt == nil {
		return nil
	}

	remain := time.Until(claims.ExpiresAt.Time)
	if remain <= 0 || p.rdb == nil {
		return nil
	}

	return p.rdb.Set(ctx, p.blacklistKey(claims.ID), "1", remain).Err()
}

func (p *JWTProvider) parseToken(raw string) (*jwtClaims, error) {
	token, err := jwt.ParseWithClaims(raw, &jwtClaims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return p.secret, nil
	})
	if err != nil || !token.Valid {
		return nil, ErrUnauthenticated
	}

	claims, ok := token.Claims.(*jwtClaims)
	if !ok {
		return nil, ErrUnauthenticated
	}
	return claims, nil
}

func (p *JWTProvider) blacklistKey(jti string) string {
	return "auth:jwt:blacklist:" + jti
}

func extractBearerToken(r *http.Request) (string, error) {
	authHeader := strings.TrimSpace(r.Header.Get("Authorization"))
	if authHeader == "" {
		return "", ErrUnauthenticated
	}
	parts := strings.SplitN(authHeader, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
		return "", ErrUnauthenticated
	}
	return strings.TrimSpace(parts[1]), nil
}
