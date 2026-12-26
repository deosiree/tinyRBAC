package main

import (
	"context"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"tinyrbac/internal/auth"
	"tinyrbac/internal/config"
	"tinyrbac/internal/middleware"
	"tinyrbac/internal/model"
)

func main() {
	cfg := config.Load()

	// 1. 初始化 PostgreSQL 与自动迁移
	db, err := gorm.Open(postgres.Open(cfg.DBDSN), &gorm.Config{})
	if err != nil {
		log.Fatalf("connect postgres failed: %v", err)
	}
	if err := model.AutoMigrate(db); err != nil {
		log.Fatalf("auto migrate failed: %v", err)
	}

	// 2. 初始化 Redis
	rdb := redis.NewClient(&redis.Options{
		Addr:     cfg.RedisAddr,
		Password: cfg.RedisPassword,
		DB:       cfg.RedisDB,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Fatalf("connect redis failed: %v", err)
	}

	// 3. 按 AUTH_MODE 装配认证策略
	var authProvider auth.Provider
	switch strings.ToLower(cfg.AuthMode) {
	case "session":
		authProvider = auth.NewSessionProvider(cfg.SessionCookieName, cfg.SessionTTL, cfg.SessionCookieSecure, rdb)
	default:
		authProvider = auth.NewJWTProvider(cfg.JWTSecret, cfg.JWTAccessTTL, rdb)
	}

	// 4. 初始化路由
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.Default()

	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"code":    0,
			"message": "ok",
			"data": gin.H{
				"auth_mode": cfg.AuthMode,
			},
		})
	})

	protected := r.Group("/api", middleware.Auth(authProvider))
	{
		protected.GET("/me", func(c *gin.Context) {
			id, _ := middleware.GetIdentity(c)
			c.JSON(http.StatusOK, gin.H{
				"code":    0,
				"message": "ok",
				"data":    id,
			})
		})
	}

	addr := ":" + cfg.AppPort
	log.Printf("tinyRBAC server listening on %s (auth_mode=%s)", addr, cfg.AuthMode)
	if err := r.Run(addr); err != nil {
		log.Fatalf("server exit: %v", err)
	}
}
