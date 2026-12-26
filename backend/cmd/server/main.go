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
	"tinyrbac/internal/handler"
	"tinyrbac/internal/middleware"
	"tinyrbac/internal/model"
	"tinyrbac/internal/service"
	"tinyrbac/web"
)

func main() {
	cfg := config.Load()

	// 1. 初始化 PostgreSQL、自动迁移与幂等 Seed
	db, err := gorm.Open(postgres.Open(cfg.DBDSN), &gorm.Config{})
	if err != nil {
		log.Fatalf("connect postgres failed: %v", err)
	}
	if err := model.AutoMigrate(db); err != nil {
		log.Fatalf("auto migrate failed: %v", err)
	}
	if err := service.Seed(db); err != nil {
		log.Fatalf("seed failed: %v", err)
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

	// 4. 装配 Service 与 Handler
	authSvc := service.NewAuthService(db)
	authHandler := handler.NewAuthHandler(authSvc, authProvider)
	rbacSvc := service.NewRBACService(db)
	rbacHandler := handler.NewRBACHandler(rbacSvc)

	// 5. 初始化路由
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.Default()

	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"code":    0,
			"message": "ok",
			"data":    gin.H{"auth_mode": cfg.AuthMode},
		})
	})
	r.POST("/api/auth/login", authHandler.Login)

	protected := r.Group("/api", middleware.Auth(authProvider))
	{
		protected.POST("/auth/logout", authHandler.Logout)
		protected.GET("/me", authHandler.Me)
		protected.GET("/menus", authHandler.Menus)

		protected.GET("/users", middleware.RequirePermission(rbacSvc, "user:list"), rbacHandler.ListUsers)
		protected.POST("/users", middleware.RequirePermission(rbacSvc, "user:create"), rbacHandler.CreateUser)
		protected.PUT("/users/:id", middleware.RequirePermission(rbacSvc, "user:edit"), rbacHandler.UpdateUser)
		protected.DELETE("/users/:id", middleware.RequirePermission(rbacSvc, "user:delete"), rbacHandler.DeleteUser)

		protected.GET("/roles", middleware.RequirePermission(rbacSvc, "role:list"), rbacHandler.ListRoles)
		protected.GET("/menus/tree", middleware.RequirePermission(rbacSvc, "menu:list"), rbacHandler.ListMenuTree)
	}

	// 6. 托管内嵌前端静态资源与 SPA 路由回退
	web.RegisterSPA(r)

	addr := ":" + cfg.AppPort
	log.Printf("tinyRBAC server listening on %s (auth_mode=%s)", addr, cfg.AuthMode)
	if err := r.Run(addr); err != nil {
		log.Fatalf("server exit: %v", err)
	}
}
