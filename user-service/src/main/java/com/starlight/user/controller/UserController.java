package com.starlight.user.controller;

import com.starlight.user.dto.LoginRequest;
import com.starlight.user.dto.LoginResponse;
import com.starlight.user.dto.RegisterRequest;
import com.starlight.user.dto.UserResponse;
import com.starlight.user.exception.ForbiddenException;
import com.starlight.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/users", "/api/users"})
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /**
     * POST /users/register
     * Register a new user
     */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(@Valid @RequestBody RegisterRequest request) {
        UserResponse response = userService.register(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    /**
     * POST /users/login
     * Authenticate user credentials
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = userService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * GET /users/{id}
     * Get user details by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long authUserId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !"ADMIN".equalsIgnoreCase(authRole)
                && (authUserId == null || !authUserId.equals(id))) {
            throw new ForbiddenException("Access denied. You are only authorized to view your own user profile.");
        }
        UserResponse response = userService.getUserById(id);
        return ResponseEntity.ok(response);
    }

    /**
     * GET /users
     * Get all users (Admin only when accessed via Gateway)
     */
    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers(
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !"ADMIN".equalsIgnoreCase(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to list all users.");
        }
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }
}
