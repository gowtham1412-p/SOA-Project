package com.starlight.user;

import com.starlight.user.controller.UserController;
import com.starlight.user.dto.RegisterRequest;
import com.starlight.user.dto.UserResponse;
import com.starlight.user.entity.User;
import com.starlight.user.exception.ForbiddenException;
import com.starlight.user.repository.UserRepository;
import com.starlight.user.security.JwtTokenProvider;
import com.starlight.user.service.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserRegistrationAndRbacTest {

    @Mock
    private UserRepository userRepository;

    private JwtTokenProvider jwtTokenProvider = new JwtTokenProvider();

    private UserServiceImpl userService;
    private UserController userController;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository, jwtTokenProvider);
        userController = new UserController(userService);
    }

    @Test
    void publicRegistrationRejectsSelfAssignedAdminRole() {
        RegisterRequest request = new RegisterRequest("Malicious User", "attacker@starlight.com", "pass1234", "ADMIN");
        when(userRepository.existsByEmail("attacker@starlight.com")).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> userService.register(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    void publicRegistrationDefaultsToUserRole() {
        RegisterRequest request = new RegisterRequest("Jane Guest", "jane@starlight.com", "pass1234", null);
        when(userRepository.existsByEmail("jane@starlight.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        UserResponse response = userService.register(request);
        assertEquals("USER", response.getRole());
        assertEquals("jane@starlight.com", response.getEmail());
    }

    @Test
    void nonAdminCannotListAllUsersOrReadAnotherUsersProfile() {
        assertThrows(ForbiddenException.class, () -> userController.getAllUsers("USER"));
        assertThrows(ForbiddenException.class, () -> userController.getUserById(5L, 2L, "USER"));
    }

    @Test
    void adminCanListAllUsersAndReadAnyProfile() {
        when(userRepository.findAll()).thenReturn(List.of(new User(1L, "Admin", "admin@starlight.com", "pw", "ADMIN")));
        when(userRepository.findById(2L)).thenReturn(Optional.of(new User(2L, "Guest", "guest@starlight.com", "pw", "USER")));

        assertEquals(1, userController.getAllUsers("ADMIN").getBody().size());
        assertEquals("guest@starlight.com", userController.getUserById(2L, 1L, "ADMIN").getBody().getEmail());
    }
}
