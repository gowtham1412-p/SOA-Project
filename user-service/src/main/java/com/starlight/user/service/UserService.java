package com.starlight.user.service;

import com.starlight.user.dto.LoginRequest;
import com.starlight.user.dto.LoginResponse;
import com.starlight.user.dto.RegisterRequest;
import com.starlight.user.dto.UserResponse;

import java.util.List;

public interface UserService {

    UserResponse register(RegisterRequest request);

    LoginResponse login(LoginRequest request);

    UserResponse getUserById(Long id);

    List<UserResponse> getAllUsers();
}
