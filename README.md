# Starlight Stays & Resorts - Microservices Architecture

"One Account, Every Property: Real-Time Hotel Booking with Microservices"

Enterprise SOA microservices-based hotel reservation platform built with Spring Boot, Spring Cloud, PostgreSQL, JWT Authentication, Resilience4j Circuit Breakers, Client-Side Load Balancing, and a modern React Vite frontend.

---

## Architecture & Service Map

| Service | Port (Local / Host) | Container Port | Technology | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL Database** | `5433` | `5432` | PostgreSQL 16 / 18 | `starlight_user_db`, `starlight_room_db`, `starlight_booking_db` |
| **Eureka Server** | `8761` | `8761` | Spring Cloud Netflix Eureka | Dynamic service registry & discovery |
| **API Gateway** | `8080` | `8080` | Spring Cloud Gateway (Reactive) | Single entry point, JWT auth filter, CORS, circuit breaker fallbacks |
| **User Service** | `8083` | `8083` | Spring Boot 3 + Spring Data JPA | Registration, login, JWT token generation, RBAC |
| **Room Service (Instance 1)** | `8081` | `8081` | Spring Boot 3 + Resilience4j | Room inventory, search/filter, date availability |
| **Room Service (Instance 2)** | `8084` | `8084` | Spring Boot 3 + Resilience4j | Load-balanced replica instance |
| **Booking Service (Instance 1)** | `8082` | `8082` | Spring Boot 3 + Resilience4j | Reservation management, reporting, concurrency locking |
| **Booking Service (Instance 2)** | `8085` | `8085` | Spring Boot 3 + Resilience4j | Load-balanced replica instance |
| **React Frontend (Dev)** | `5173` | — | Vite + React 19 + Tailwind CSS | Local developer UI |
| **React Frontend (Container)** | `3000` | `3000` | Nginx Alpine + React SPA | Production containerized UI with API Gateway reverse proxy |

---

## Deployment Option 1: Docker Compose

Docker Compose coordinates all 9 containers (PostgreSQL, Eureka, API Gateway, User Service, Room Service 1 & 2, Booking Service 1 & 2, and Nginx Frontend) with automatic healthchecks, startup dependencies, and lean JVM memory bounds (`-Xms32m -Xmx160m -XX:+UseSerialGC`).

### 1. Build Backend Artifacts First
Ensure the backend JARs are packaged:
```powershell
.\mvnw.cmd clean package -DskipTests
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```

### 3. Validate Docker Compose Configuration
```powershell
docker compose config
```

### 4. Build and Start All Containers
```powershell
docker compose up -d --build
```

### 5. Check Container Status and Health
```powershell
docker compose ps
```
All services will show `(healthy)` status once initialized.

### 6. View Logs
```powershell
# Follow logs for all services
docker compose logs -f

# Follow logs for a specific service
docker compose logs -f room-service-1
docker compose logs -f booking-service-1
docker compose logs -f api-gateway
```

### 7. Stop Containers
```powershell
# Stop without deleting database volumes
docker compose down

# Stop and wipe database volumes (clean slate)
docker compose down -v
```

---

## Deployment Option 2: Terraform (Docker Provider)

Terraform provides an independent Infrastructure-as-Code deployment using the `kreuzwerker/docker` provider compatible with Windows Docker Desktop.

> **Note:** Docker Compose and Terraform are alternative deployment methods. Do **NOT** run both simultaneously to avoid port conflicts on `8080`, `8081`, `8082`, etc. Stop Docker Compose before running Terraform.

### 1. Build Backend Artifacts
```powershell
.\mvnw.cmd clean package -DskipTests
```

### 2. Initialize Terraform
Navigate to the `terraform` directory:
```powershell
cd terraform
terraform init
```

### 3. Create Variable Values File
```powershell
Copy-Item terraform.tfvars.example terraform.tfvars
```

### 4. Validate Configuration
```powershell
terraform validate
```

### 5. Plan Deployment
```powershell
terraform plan
```

### 6. Provision Infrastructure
```powershell
terraform apply -auto-approve
```

### 7. Destroy Infrastructure
```powershell
terraform destroy -auto-approve
```

---

## Preserving or Importing Existing PostgreSQL Data

If you have existing data in your local PostgreSQL installation (e.g., on port 5433) and want to import it into the Docker environment:

### Step 1: Export Existing Databases from Host
Open PowerShell and run `pg_dump` for each database:
```powershell
# Export User DB
pg_dump -h localhost -p 5433 -U postgres -d starlight_user_db -F p -f backup_user.sql

# Export Room DB
pg_dump -h localhost -p 5433 -U postgres -d starlight_room_db -F p -f backup_room.sql

# Export Booking DB
pg_dump -h localhost -p 5433 -U postgres -d starlight_booking_db -F p -f backup_booking.sql
```

### Step 2: Import into Docker PostgreSQL Container
Once the Docker or Terraform postgres container is running:
```powershell
# Import into User DB
Get-Content backup_user.sql | docker exec -i starlight-postgres psql -U postgres -d starlight_user_db

# Import into Room DB
Get-Content backup_room.sql | docker exec -i starlight-postgres psql -U postgres -d starlight_room_db

# Import into Booking DB
Get-Content backup_booking.sql | docker exec -i starlight-postgres psql -U postgres -d starlight_booking_db
```

---

## Demonstrating Features to Reviewers

### 1. Service Discovery (Eureka Dashboard)
Open: `http://localhost:8761`
Verify that `USER-SERVICE`, `ROOM-SERVICE` (2 instances), and `BOOKING-SERVICE` (2 instances) are all registered and UP.

### 2. Client-Side Load Balancing (Round-Robin)
- **Room Service:**
  ```powershell
  curl.exe -i http://localhost:8080/rooms/instance-info
  ```
  Alternates between `X-Served-By: room-service:8081` and `X-Served-By: room-service:8084`.
- **Booking Service:**
  ```powershell
  curl.exe -i http://localhost:8080/bookings/instance-info
  ```
  Alternates between `X-Served-By: booking-service:8082` and `X-Served-By: booking-service:8085`.

### 3. Resilience4j Circuit Breaker & Fallback
- Stop Room Service containers (`docker stop starlight-room-service-1 starlight-room-service-2`).
- Call `http://localhost:8080/rooms`.
- The Gateway immediately trips to the Resilience4j fallback and returns `503 Service Unavailable`:
  ```json
  {
    "status": 503,
    "error": "Service Unavailable",
    "service": "ROOM-SERVICE",
    "circuitBreaker": "OPEN / TIMEOUT",
    "message": "Room Service is currently unavailable or experiencing heavy load. Please try again shortly."
  }
  ```
- Inspect Actuator metrics at `http://localhost:8080/actuator/circuitbreakers`.

### 4. Frontend Application
- **Docker Nginx Deployment:** `http://localhost:3000`
- **Local Dev Deployment:** `http://localhost:5173`
- Supports guest booking, room search & filtering, date availability, and Admin Portal with RBAC, summary statistics, and booking reports.
