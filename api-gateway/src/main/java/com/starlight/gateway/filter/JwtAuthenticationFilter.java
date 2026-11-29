package com.starlight.gateway.filter;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.starlight.gateway.security.JwtTokenValidator;

import reactor.core.publisher.Mono;

@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtTokenValidator tokenValidator;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Endpoints that do NOT require JWT authentication
    private static final List<String> PUBLIC_ENDPOINTS = List.of(
            "/users/register",
            "/users/login",
            "/api/users/register",
            "/api/users/login",
            "/eureka",
            "/bookings/instance-info",
            "/api/bookings/instance-info",
            "/fallback/room-service",
            "/fallback/booking-service",
            "/fallback/user-service"
    );

    public JwtAuthenticationFilter(JwtTokenValidator tokenValidator) {
        this.tokenValidator = tokenValidator;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();

        log.debug("API Gateway filtering request to path: {}", path);

        // 0. Allow preflight OPTIONS requests for CORS
        if (request.getMethod() == org.springframework.http.HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);

        // 1. Allow public endpoints without token
        if (isPublicEndpoint(request)) {
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                if (tokenValidator.validateToken(token)) {
                    try {
                        Long userId = tokenValidator.getUserIdFromToken(token);
                        String email = tokenValidator.getEmailFromToken(token);
                        String role = tokenValidator.getRoleFromToken(token);

                        ServerHttpRequest modifiedRequest = exchange.getRequest().mutate()
                                .header("X-User-Id", String.valueOf(userId))
                                .header("X-User-Email", email)
                                .header("X-User-Role", role)
                                .build();
                        return chain.filter(exchange.mutate().request(modifiedRequest).build());
                    } catch (Exception ignored) {
                    }
                }
            }
            return chain.filter(exchange);
        }

        // 2. Validate presence of Authorization header
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            log.warn("Unauthorized request to {}: Missing or invalid Authorization header", path);
            return onError(exchange, "Missing or invalid Authorization header. Expected format: 'Authorization: Bearer <token>'", HttpStatus.UNAUTHORIZED);
        }

        // 3. Extract and validate JWT
        String token = authHeader.substring(7);
        if (!tokenValidator.validateToken(token)) {
            log.warn("Unauthorized request to {}: JWT signature validation failed or token expired", path);
            return onError(exchange, "Invalid or expired JWT token. Please authenticate via /users/login to obtain a valid token.", HttpStatus.UNAUTHORIZED);
        }

        // 4. Extract claims and propagate identity headers downstream
        try {
            Long userId = tokenValidator.getUserIdFromToken(token);
            String email = tokenValidator.getEmailFromToken(token);
            String role = normalizeRole(tokenValidator.getRoleFromToken(token));

            // Enforce ADMIN role for admin-only endpoints
            if (isAdminOnlyEndpoint(request) && !"ADMIN".equals(role)) {
                log.warn("Forbidden request to {}: User {} with role {} does not have ADMIN privileges", path, email, role);
                return onError(exchange, "Access denied. Only ADMIN users are authorized to access this resource.", HttpStatus.FORBIDDEN);
            }

            // Enforce owner-or-ADMIN check on user-scoped endpoints (/users/{id}, /bookings/user/{id})
            Long requestedOwnerId = extractScopedUserId(path);
            if (requestedOwnerId != null && !"ADMIN".equals(role) && !requestedOwnerId.equals(userId)) {
                log.warn("Forbidden request to {}: User {} (ID {}) attempted to access user ID {} data", path, email, userId, requestedOwnerId);
                return onError(exchange, "Access denied. You can only access your own account and booking records.", HttpStatus.FORBIDDEN);
            }

            ServerHttpRequest modifiedRequest = exchange.getRequest().mutate()
                    .header("X-User-Id", String.valueOf(userId))
                    .header("X-User-Email", email)
                    .header("X-User-Role", role)
                    .build();

            log.debug("Successfully authenticated user '{}' with role '{}' for path '{}'", email, role, path);
            return chain.filter(exchange.mutate().request(modifiedRequest).build());

        } catch (Exception ex) {
            log.error("Error extracting JWT claims: {}", ex.getMessage());
            return onError(exchange, "Could not process JWT token claims: " + ex.getMessage(), HttpStatus.UNAUTHORIZED);
        }
    }

    private String normalizePath(String path) {
        if (path == null) {
            return "";
        }
        String normalized = path.endsWith("/") && path.length() > 1 ? path.substring(0, path.length() - 1) : path;
        if (normalized.startsWith("/api/")) {
            return normalized.substring(4);
        }
        return normalized;
    }

    private String normalizeRole(String role) {
        if (role == null) {
            return "";
        }
        String upper = role.trim().toUpperCase();
        if (upper.startsWith("ROLE_")) {
            return upper.substring(5);
        }
        return upper;
    }

    private boolean isPublicEndpoint(ServerHttpRequest request) {
        String rawPath = request.getURI().getPath();
        String path = normalizePath(rawPath);
        org.springframework.http.HttpMethod method = request.getMethod();

        if (PUBLIC_ENDPOINTS.stream().anyMatch(p -> normalizePath(p).equalsIgnoreCase(path))
                || rawPath.startsWith("/eureka")
                || rawPath.contains("/h2-console")
                || rawPath.startsWith("/v3/api-docs")
                || rawPath.startsWith("/swagger-ui")) {
            return true;
        }

        // Public GET requests for viewing rooms and checking availability
        if (method == org.springframework.http.HttpMethod.GET && path.startsWith("/rooms")) {
            return true;
        }

        return false;
    }

    private boolean isAdminOnlyEndpoint(ServerHttpRequest request) {
        String path = normalizePath(request.getURI().getPath());
        org.springframework.http.HttpMethod method = request.getMethod();

        // Room creation, updates, and deletion require ADMIN
        if (path.startsWith("/rooms")) {
            return method == org.springframework.http.HttpMethod.POST
                    || method == org.springframework.http.HttpMethod.PUT
                    || method == org.springframework.http.HttpMethod.DELETE;
        }

        // Listing all bookings or querying room active booking count or reports requires ADMIN
        if (method == org.springframework.http.HttpMethod.GET
                && ("/bookings".equals(path) || path.startsWith("/bookings/room/") || path.startsWith("/bookings/reports"))) {
            return true;
        }

        // Listing all users requires ADMIN
        if (method == org.springframework.http.HttpMethod.GET && "/users".equals(path)) {
            return true;
        }

        return false;
    }

    private Long extractScopedUserId(String rawPath) {
        String path = normalizePath(rawPath);
        if (path.startsWith("/bookings/user/")) {
            return parseTrailingId(path.substring("/bookings/user/".length()));
        }
        if (path.startsWith("/users/")) {
            String segment = path.substring("/users/".length());
            if (!segment.equalsIgnoreCase("login") && !segment.equalsIgnoreCase("register")) {
                return parseTrailingId(segment);
            }
        }
        return null;
    }

    private Long parseTrailingId(String segment) {
        if (segment == null || segment.contains("/") || segment.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(segment);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Mono<Void> onError(ServerWebExchange exchange, String message, HttpStatus httpStatus) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(httpStatus);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> errorDetails = new LinkedHashMap<>();
        errorDetails.put("timestamp", LocalDateTime.now().toString());
        errorDetails.put("status", httpStatus.value());
        errorDetails.put("error", httpStatus.getReasonPhrase());
        errorDetails.put("message", message);
        errorDetails.put("path", exchange.getRequest().getURI().getPath());

        byte[] bytes;
        try {
            bytes = objectMapper.writeValueAsBytes(errorDetails);
        } catch (JsonProcessingException e) {
            bytes = ("{\"error\":\"" + message + "\"}").getBytes();
        }

        DataBuffer buffer = response.bufferFactory().wrap(bytes);
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return -100; // High precedence before routing filters
    }
}
