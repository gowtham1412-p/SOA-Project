output "eureka_dashboard_url" {
  description = "Eureka Server service discovery dashboard URL"
  value       = "http://localhost:${var.eureka_port}"
}

output "api_gateway_url" {
  description = "Central Spring Cloud API Gateway URL"
  value       = "http://localhost:${var.gateway_port}"
}

output "frontend_url" {
  description = "Nginx React Frontend application URL"
  value       = "http://localhost:${var.frontend_port}"
}

output "room_service_instances" {
  description = "Room Service load-balanced instances"
  value = [
    "http://localhost:8081",
    "http://localhost:8084"
  ]
}

output "booking_service_instances" {
  description = "Booking Service load-balanced instances"
  value = [
    "http://localhost:8082",
    "http://localhost:8085"
  ]
}

output "postgres_host_port" {
  description = "PostgreSQL database port mapped on host"
  value       = "localhost:${var.postgres_port}"
}
