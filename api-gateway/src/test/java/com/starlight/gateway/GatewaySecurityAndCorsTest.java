package com.starlight.gateway;

import com.starlight.gateway.config.CorsConfig;
import com.starlight.gateway.filter.JwtAuthenticationFilter;
import com.starlight.gateway.security.JwtTokenValidator;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.server.WebHandler;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GatewaySecurityAndCorsTest {

    private static final String TEST_SECRET = "TestOnlyJwtSigningKeyForUnitTestingAtLeast32Chars!";

    private WebTestClient webTestClient;
    private String userToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        JwtTokenValidator validator = new JwtTokenValidator();
        ReflectionTestUtils.setField(validator, "jwtSecret", TEST_SECRET);

        JwtAuthenticationFilter jwtFilter = new JwtAuthenticationFilter(validator);

        CorsConfig corsConfig = new CorsConfig();
        ReflectionTestUtils.setField(corsConfig, "allowedOrigins", "http://localhost:5173");
        CorsWebFilter corsWebFilter = corsConfig.corsWebFilter();

        GatewayFilterChain passThroughChain = exchange -> {
            if (!exchange.getResponse().isCommitted()) {
                exchange.getResponse().setStatusCode(HttpStatus.OK);
                String forwardedRole = exchange.getRequest().getHeaders().getFirst("X-User-Role");
                if (forwardedRole != null) {
                    exchange.getResponse().getHeaders().add("X-Forwarded-Role", forwardedRole);
                }
                return exchange.getResponse().setComplete();
            }
            return Mono.empty();
        };

        WebHandler handler = exchange -> jwtFilter.filter(exchange, passThroughChain);

        webTestClient = WebTestClient.bindToWebHandler(handler)
                .webFilter(corsWebFilter)
                .configureClient()
                .baseUrl("http://localhost:8080")
                .build();

        userToken = createToken(2L, "guest@starlight.com", "Demo Guest", "USER");
        adminToken = createToken(1L, "admin@starlight.com", "System Admin", "ADMIN");
    }

    private String createToken(Long userId, String email, String name, String role) {
        Key key = Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .claim("userId", userId)
                .claim("role", role)
                .claim("name", name)
                .setSubject(email)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 3600_000))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    @Test
    void corsPreflightFromFrontendOriginSucceedsWithoutDuplicateHeaders() {
        webTestClient.options()
                .uri("/rooms")
                .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization, Content-Type")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().value(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, origin ->
                        assertEquals("http://localhost:5173", origin))
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true")
                .expectHeader().values(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, values ->
                        assertEquals(List.of("http://localhost:5173"), values));
    }

    @Test
    void corsPreflightFromDisallowedOriginIsRejected() {
        webTestClient.options()
                .uri("/rooms")
                .header(HttpHeaders.ORIGIN, "http://unauthorized-origin.example.com")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .exchange()
                .expectStatus().isForbidden()
                .expectHeader().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN);
    }

    @Test
    void protectedEndpointsReturn401WithoutToken() {
        webTestClient.get().uri("/bookings").exchange().expectStatus().isUnauthorized();
        webTestClient.post().uri("/rooms").exchange().expectStatus().isUnauthorized();
        webTestClient.get().uri("/users").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void normalUserIsForbiddenFromAdminEndpoints() {
        webTestClient.post()
                .uri("/rooms")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();

        webTestClient.put()
                .uri("/rooms/1")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();

        webTestClient.delete()
                .uri("/rooms/1")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();

        webTestClient.get()
                .uri("/bookings")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();

        webTestClient.get()
                .uri("/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();

        webTestClient.get()
                .uri("/bookings/user/99")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isForbidden();
    }

    @Test
    void normalUserCanAccessOwnBookingsAndPublicRooms() {
        webTestClient.get()
                .uri("/rooms")
                .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173");

        webTestClient.get()
                .uri("/bookings/user/2")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + userToken)
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("X-Forwarded-Role", "USER");
    }

    @Test
    void adminUserCanAccessAllAdminEndpoints() {
        webTestClient.post()
                .uri("/rooms")
                .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("X-Forwarded-Role", "ADMIN")
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173");

        webTestClient.get()
                .uri("/bookings")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .exchange()
                .expectStatus().isOk();

        webTestClient.get()
                .uri("/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .exchange()
                .expectStatus().isOk();
    }
}
