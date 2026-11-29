variable "docker_host" {
  description = "Docker daemon connection URL (npipe:////./pipe/docker_engine for Windows Docker Desktop, unix:///var/run/docker.sock for Linux/macOS)"
  type        = string
  default     = "npipe:////./pipe/docker_engine"
}

variable "environment" {
  description = "Target deployment environment"
  type        = string
  default     = "production"
}

variable "db_username" {
  description = "PostgreSQL administrator username"
  type        = string
  default     = "postgres"
}

variable "db_password" {
  description = "PostgreSQL administrator password"
  type        = string
  default     = "1412"
  sensitive   = true
}

variable "postgres_port" {
  description = "Host port mapped to PostgreSQL container"
  type        = number
  default     = 5433
}

variable "eureka_port" {
  description = "Host port mapped to Eureka Server"
  type        = number
  default     = 8761
}

variable "gateway_port" {
  description = "Host port mapped to API Gateway"
  type        = number
  default     = 8080
}

variable "frontend_port" {
  description = "Host port mapped to Nginx React Frontend"
  type        = number
  default     = 3000
}

variable "jwt_secret" {
  description = "HMAC-SHA256 secret key for signing and validating JWT tokens"
  type        = string
  default     = "StarlightSecretKeyForJwtTokenValidationMustBeAtLeast256BitsLong2026"
  sensitive   = true
}
