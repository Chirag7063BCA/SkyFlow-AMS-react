package com.skyflow.server.admin;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private volatile boolean adminSeedChecked;

    public AdminAuthController(
            AdminUserRepository adminUserRepository,
            PasswordEncoder passwordEncoder) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody(required = false) Map<String, String> req) {
        String username = req != null && req.get("username") != null ? req.get("username").trim() : "";
        String password = req != null && req.get("password") != null ? req.get("password") : "";

        if (username.isEmpty() || password.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "Username and password are required."));
        }

        ensureDefaultAdmin();

        Optional<AdminUser> adminOpt = adminUserRepository.findByUsernameIgnoreCase(username);
        if (adminOpt.isEmpty() || !Boolean.TRUE.equals(adminOpt.get().getActive())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Invalid admin username or password."));
        }

        AdminUser admin = adminOpt.get();
        if (!passwordEncoder.matches(password, admin.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Invalid admin username or password."));
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "admin", Map.of(
                        "id", admin.getId(),
                        "username", admin.getUsername(),
                        "fullName", admin.getFullName() != null ? admin.getFullName() : admin.getUsername(),
                        "role", admin.getRole())));
    }

    public void ensureDefaultAdmin() {
        if (adminSeedChecked) return;
        synchronized (this) {
            if (adminSeedChecked) return;
            if (adminUserRepository.count() == 0) {
                AdminUser defaultAdmin = new AdminUser();
                defaultAdmin.setUsername("chirag");
                defaultAdmin.setFullName("Chirag Admin");
                defaultAdmin.setRole("SUPER_ADMIN");
                defaultAdmin.setPasswordHash(passwordEncoder.encode("admin123"));
                defaultAdmin.setActive(true);
                adminUserRepository.save(defaultAdmin);
            }
            adminSeedChecked = true;
        }
    }
}
