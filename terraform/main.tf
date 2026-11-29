# Starlight Stays & Resorts - Terraform Docker Deployment
# Provisions isolated containers, images, network, and persistent volume

# 1. Internal Docker Bridge Network
resource "docker_network" "starlight_network" {
  name   = "starlight-tf-network"
  driver = "bridge"
}

# 2. PostgreSQL Persistent Volume
resource "docker_volume" "postgres_data" {
  name = "starlight-tf-postgres-data"
}

# 3. Docker Images
resource "docker_image" "postgres" {
  name         = "postgres:16-alpine"
  keep_locally = true
}

resource "docker_image" "eureka_server" {
  name = "starlight-eureka-server:tf"
  build {
    context    = abspath("${path.module}/../eureka-server")
    dockerfile = "Dockerfile"
  }
}

resource "docker_image" "user_service" {
  name = "starlight-user-service:tf"
  build {
    context    = abspath("${path.module}/../user-service")
    dockerfile = "Dockerfile"
  }
}

resource "docker_image" "room_service" {
  name = "starlight-room-service:tf"
  build {
    context    = abspath("${path.module}/../room-service")
    dockerfile = "Dockerfile"
  }
}

resource "docker_image" "booking_service" {
  name = "starlight-booking-service:tf"
  build {
    context    = abspath("${path.module}/../booking-service")
    dockerfile = "Dockerfile"
  }
}

resource "docker_image" "api_gateway" {
  name = "starlight-api-gateway:tf"
  build {
    context    = abspath("${path.module}/../api-gateway")
    dockerfile = "Dockerfile"
  }
}

resource "docker_image" "frontend" {
  name = "starlight-frontend:tf"
  build {
    context    = abspath("${path.module}/../frontend")
    dockerfile = "Dockerfile"
  }
}

# 4. Containers

# PostgreSQL Container
resource "docker_container" "postgres" {
  name  = "starlight-tf-postgres"
  image = docker_image.postgres.image_id

  env = [
    "POSTGRES_USER=${var.db_username}",
    "POSTGRES_PASSWORD=${var.db_password}",
    "POSTGRES_DB=starlight_user_db"
  ]

  ports {
    internal = 5432
    external = 5434
  }

  mounts {
    target = "/var/lib/postgresql/data"
    source = docker_volume.postgres_data.name
    type   = "volume"
  }

  mounts {
    target    = "/docker-entrypoint-initdb.d/init-databases.sql"
    source    = abspath("${path.module}/../docker/postgres/init-databases.sql")
    type      = "bind"
    read_only = true
  }

  networks_advanced {
    name    = docker_network.starlight_network.name
    aliases = ["postgres"]
  }
}

# Eureka Server Container
resource "docker_container" "eureka_server" {
  name  = "starlight-tf-eureka-server"
  image = docker_image.eureka_server.image_id

  env = [
    "EUREKA_HOSTNAME=eureka-server"
  ]

  ports {
    internal = 8761
    external = var.eureka_port
  }

  networks_advanced {
    name    = docker_network.starlight_network.name
    aliases = ["eureka-server"]
  }
}

# User Service Container
resource "docker_container" "user_service" {
  name  = "starlight-tf-user-service"
  image = docker_image.user_service.image_id

  env = [
    "SERVER_PORT=8083",
    "DB_HOST=postgres",
    "DB_PORT=5432",
    "DB_USERNAME=${var.db_username}",
    "DB_PASSWORD=${var.db_password}",
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=user-service:8083",
    "JWT_SECRET=${var.jwt_secret}"
  ]

  ports {
    internal = 8083
    external = 8083
  }

  networks_advanced {
    name    = docker_network.starlight_network.name
    aliases = ["user-service"]
  }

  depends_on = [
    docker_container.postgres,
    docker_container.eureka_server
  ]
}

# Room Service Instance 1 Container (Port 8081)
resource "docker_container" "room_service_1" {
  name  = "starlight-tf-room-service-1"
  image = docker_image.room_service.image_id

  env = [
    "SERVER_PORT=8081",
    "DB_HOST=postgres",
    "DB_PORT=5432",
    "DB_USERNAME=${var.db_username}",
    "DB_PASSWORD=${var.db_password}",
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=room-service:8081"
  ]

  ports {
    internal = 8081
    external = 8081
  }

  networks_advanced {
    name = docker_network.starlight_network.name
  }

  depends_on = [
    docker_container.postgres,
    docker_container.eureka_server
  ]
}

# Room Service Instance 2 Container (Port 8084 - Load Balancing Instance)
resource "docker_container" "room_service_2" {
  name  = "starlight-tf-room-service-2"
  image = docker_image.room_service.image_id

  env = [
    "SERVER_PORT=8084",
    "DB_HOST=postgres",
    "DB_PORT=5432",
    "DB_USERNAME=${var.db_username}",
    "DB_PASSWORD=${var.db_password}",
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=room-service:8084"
  ]

  ports {
    internal = 8084
    external = 8084
  }

  networks_advanced {
    name = docker_network.starlight_network.name
  }

  depends_on = [
    docker_container.postgres,
    docker_container.eureka_server
  ]
}

# Booking Service Instance 1 Container (Port 8082)
resource "docker_container" "booking_service_1" {
  name  = "starlight-tf-booking-service-1"
  image = docker_image.booking_service.image_id

  env = [
    "SERVER_PORT=8082",
    "DB_HOST=postgres",
    "DB_PORT=5432",
    "DB_USERNAME=${var.db_username}",
    "DB_PASSWORD=${var.db_password}",
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=booking-service:8082"
  ]

  ports {
    internal = 8082
    external = 8082
  }

  networks_advanced {
    name = docker_network.starlight_network.name
  }

  depends_on = [
    docker_container.postgres,
    docker_container.eureka_server
  ]
}

# Booking Service Instance 2 Container (Port 8085 - Load Balancing Instance)
resource "docker_container" "booking_service_2" {
  name  = "starlight-tf-booking-service-2"
  image = docker_image.booking_service.image_id

  env = [
    "SERVER_PORT=8085",
    "DB_HOST=postgres",
    "DB_PORT=5432",
    "DB_USERNAME=${var.db_username}",
    "DB_PASSWORD=${var.db_password}",
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=booking-service:8085"
  ]

  ports {
    internal = 8085
    external = 8085
  }

  networks_advanced {
    name = docker_network.starlight_network.name
  }

  depends_on = [
    docker_container.postgres,
    docker_container.eureka_server
  ]
}

# Spring Cloud API Gateway Container (Port 8080)
resource "docker_container" "api_gateway" {
  name  = "starlight-tf-api-gateway"
  image = docker_image.api_gateway.image_id

  env = [
    "EUREKA_SERVER_URL=http://eureka-server:8761/eureka/",
    "EUREKA_INSTANCE_ID=api-gateway:8080",
    "JWT_SECRET=${var.jwt_secret}",
    "CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000"
  ]

  ports {
    internal = 8080
    external = var.gateway_port
  }

  networks_advanced {
    name    = docker_network.starlight_network.name
    aliases = ["api-gateway"]
  }

  depends_on = [
    docker_container.eureka_server
  ]
}

# React Nginx Frontend Container (Port 3000)
resource "docker_container" "frontend" {
  name  = "starlight-tf-frontend"
  image = docker_image.frontend.image_id

  ports {
    internal = 3000
    external = 3001
  }

  networks_advanced {
    name    = docker_network.starlight_network.name
    aliases = ["frontend"]
  }

  depends_on = [
    docker_container.api_gateway
  ]
}
