package config

import (
	"os"
	"strconv"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	AppEnv  string
	AppPort string

	AuthMode string // jwt | session

	JWTSecret     string
	JWTAccessTTL  time.Duration
	JWTRefreshTTL time.Duration

	SessionCookieName   string
	SessionTTL          time.Duration
	SessionCookieSecure bool

	DBDSN         string
	RedisAddr     string
	RedisPassword string
	RedisDB       int
}

// Load 优先加载根目录或当前目录的 .env 文件，再用环境变量覆盖默认值。
func Load() *Config {
	_ = godotenv.Load("../.env", ".env")

	return &Config{
		AppEnv:              getEnv("APP_ENV", "development"),
		AppPort:             getEnv("APP_PORT", "8080"),
		AuthMode:            getEnv("AUTH_MODE", "jwt"),
		JWTSecret:           getEnv("JWT_SECRET", "replace-with-a-strong-random-secret"),
		JWTAccessTTL:        getDuration("JWT_ACCESS_TTL", 2*time.Hour),
		JWTRefreshTTL:       getDuration("JWT_REFRESH_TTL", 168*time.Hour),
		SessionCookieName:   getEnv("SESSION_COOKIE_NAME", "tinyrbac_sid"),
		SessionTTL:          getDuration("SESSION_TTL", 24*time.Hour),
		SessionCookieSecure: getBool("SESSION_COOKIE_SECURE", false),
		DBDSN:               getEnv("DB_DSN", "postgres://tinyrbac:tinyrbac123@localhost:5432/tinyrbac?sslmode=disable"),
		RedisAddr:           getEnv("REDIS_ADDR", "localhost:6379"),
		RedisPassword:       getEnv("REDIS_PASSWORD", ""),
		RedisDB:             getInt("REDIS_DB", 0),
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getDuration(key string, fallback time.Duration) time.Duration {
	if v := os.Getenv(key); v != "" {
		if d, err := time.ParseDuration(v); err == nil {
			return d
		}
	}
	return fallback
}

func getBool(key string, fallback bool) bool {
	if v := os.Getenv(key); v != "" {
		if b, err := strconv.ParseBool(v); err == nil {
			return b
		}
	}
	return fallback
}

func getInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}
