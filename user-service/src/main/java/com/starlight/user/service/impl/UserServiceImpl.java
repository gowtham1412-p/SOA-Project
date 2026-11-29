package com.starlight.user.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import com.starlight.user.dto.LoginRequest;
import com.starlight.user.dto.LoginResponse;
import com.starlight.user.dto.RegisterRequest;
import com.starlight.user.dto.UserResponse;
import com.starlight.user.entity.User;
import com.starlight.user.exception.ForbiddenException;
import com.starlight.user.exception.InvalidCredentialsException;
import com.starlight.user.exception.ResourceNotFoundException;
import com.starlight.user.exception.UserAlreadyExistsException;
import com.starlight.user.repository.UserRepository;
import com.starlight.user.security.JwtTokenProvider;
import com.starlight.user.service.UserService;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;

    public UserServiceImpl(UserRepository userRepository, JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    public UserResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // 1. Check if email is already in use
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new UserAlreadyExistsException("An account with email '" + request.getEmail() + "' already exists");
        }

        // 2. Public registration always creates a USER account and rejects self-assigned privileged roles
        if (request.getRole() != null && !request.getRole().isBlank()
                && !"USER".equalsIgnoreCase(request.getRole().trim())) {
            throw new ForbiddenException("Self-assignment of role '" + request.getRole() + "' is not allowed during public registration");
        }
        String role = "USER";

        // 3. Build and save entity
        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(request.getPassword());
        user.setRole(role);

        User savedUser = userRepository.save(user);

        return new UserResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getRole(),
                "User registered successfully"
        );
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // 1. Find user by email
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        // 2. Verify password
        if (!user.getPassword().equals(request.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        // 3. Generate signed JWT token
        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getName(), user.getRole());

        // 4. Return LoginResponse with valid JWT Bearer token
        return new LoginResponse(
                "Login successful",
                token,
                "Bearer",
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }

    @Override
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                "User details retrieved successfully"
        );
    }

    @Override
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(user -> new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole()))
                .toList();
    }
}
