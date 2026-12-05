package com.skyflow.server.auth;

import com.skyflow.server.auth.dto.AuthResponse;
import com.skyflow.server.auth.dto.GoogleAuthRequest;
import com.skyflow.server.auth.dto.LoginRequest;
import com.skyflow.server.auth.dto.RegisterRequest;
import com.skyflow.server.auth.dto.UpdateProfileRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("SkyFlow Auth API is running!");
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> getAllUsers() {
        return ResponseEntity.ok(authService.getAllUsersSummary());
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody RegisterRequest req) {
        if (req.email() == null || req.email().isBlank() ||
            req.password() == null || req.password().isBlank() ||
            req.fullName() == null || req.fullName().isBlank()) {
            return ResponseEntity.badRequest().body(
                new AuthResponse(
                    false,
                    "Please provide full name, email, and password.",
                    null
                )
            );
        }

        String email = req.email().trim().toLowerCase();
        if (authService.emailExists(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(
                new AuthResponse(
                    false,
                    "An account with this email already exists. " +
                    "Please Sign In.",
                    null
                )
            );
        }

        User saved = authService.registerUser(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(
            new AuthResponse(
                true,
                "Account created successfully!",
                AuthResponse.UserData.fromUser(saved)
            )
        );
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @RequestBody LoginRequest req) {
        if (req.email() == null || req.email().isBlank() ||
            req.password() == null || req.password().isBlank()) {
            return ResponseEntity.badRequest().body(
                new AuthResponse(
                    false,
                    "Please enter both email and password.",
                    null
                )
            );
        }

        String email = req.email().trim().toLowerCase();
        var userOpt = authService.findUserByEmail(email);

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                new AuthResponse(
                    false,
                    "No account found with this email. Please Sign Up.",
                    null
                )
            );
        }

        User user = userOpt.get();
        if (!authService.verifyPassword(req.password(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                new AuthResponse(
                    false,
                    "Incorrect password! Please try again.",
                    null
                )
            );
        }

        return ResponseEntity.ok(
            new AuthResponse(
                true,
                "Logged in successfully!",
                AuthResponse.UserData.fromUser(user)
            )
        );
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleAuth(
            @RequestBody GoogleAuthRequest req) {
        if (req.email() == null || req.email().isBlank()) {
            return ResponseEntity.badRequest().body(
                new AuthResponse(
                    false,
                    "Google account email is required.",
                    null
                )
            );
        }

        GoogleUser saved = authService.syncGoogleUser(req);

        return ResponseEntity.ok(
            new AuthResponse(
                true,
                "Google account synchronized in database!",
                AuthResponse.UserData.fromGoogleUser(saved)
            )
        );
    }

    @PutMapping("/profile")
    public ResponseEntity<AuthResponse> updateProfile(
            @RequestBody UpdateProfileRequest req) {
        if (req.email() == null || req.email().isBlank()) {
            return ResponseEntity.badRequest().body(
                new AuthResponse(false, "User email is required.", null)
            );
        }

        AuthResponse response = authService.updateProfile(req);

        if (response == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                new AuthResponse(
                    false,
                    "User account not found in database.",
                    null
                )
            );
        }

        if (!response.success()) {
            return ResponseEntity.badRequest().body(response);
        }

        return ResponseEntity.ok(response);
    }
}
