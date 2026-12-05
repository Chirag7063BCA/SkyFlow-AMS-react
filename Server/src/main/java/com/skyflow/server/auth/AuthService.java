package com.skyflow.server.auth;

import com.skyflow.server.auth.dto.AuthResponse;
import com.skyflow.server.auth.dto.GoogleAuthRequest;
import com.skyflow.server.auth.dto.RegisterRequest;
import com.skyflow.server.auth.dto.UpdateProfileRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AuthService {

    private static final long NAME_CHANGE_DAYS = 30;

    private final UserRepository userRepository;
    private final GoogleUserRepository googleUserRepository;
    private final PasswordEncoder passwordEncoder;
    private volatile Map<String, Object> cachedUsersSummary;

    public AuthService(UserRepository userRepository,
                       GoogleUserRepository googleUserRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.googleUserRepository = googleUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Object> getAllUsersSummary() {
        Map<String, Object> current = cachedUsersSummary;
        if (current != null) return current;

        synchronized (this) {
            if (cachedUsersSummary != null) return cachedUsersSummary;
            List<Map<String, Object>> regularUsers = userRepository
                    .findAll().stream()
                    .map(u -> Map.<String, Object>of(
                            "id", u.getId(),
                            "fullName", u.getFullName() != null
                                    ? u.getFullName() : "",
                            "email", u.getEmail() != null ? u.getEmail() : "",
                            "createdAt", u.getCreatedAt() != null
                                    ? u.getCreatedAt().toString() : "",
                            "type", "Standard"
                    ))
                    .toList();

            List<Map<String, Object>> googleUsers = googleUserRepository
                    .findAll().stream()
                    .map(g -> Map.<String, Object>of(
                            "id", g.getId(),
                            "fullName", g.getName() != null ? g.getName() : "",
                            "email", g.getEmail() != null ? g.getEmail() : "",
                            "picture", g.getPicture() != null ? g.getPicture() : "",
                            "lastLogin", g.getLastLogin() != null
                                    ? g.getLastLogin().toString() : "",
                            "type", "Google"
                    ))
                    .toList();

            cachedUsersSummary = Map.of(
                    "totalUsers", regularUsers.size() + googleUsers.size(),
                    "standardUsers", regularUsers,
                    "googleUsers", googleUsers
            );
            return cachedUsersSummary;
        }
    }

    public void invalidateUsersCache() {
        cachedUsersSummary = null;
    }

    public boolean emailExists(String email) {
        return userRepository.existsByEmail(email.trim().toLowerCase());
    }

    public User registerUser(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        String hashedPassword = passwordEncoder.encode(req.password());
        User saved = userRepository.save(
            new User(req.fullName().trim(), email, hashedPassword)
        );
        invalidateUsersCache();
        return saved;
    }

    public Optional<User> findUserByEmail(String email) {
        return userRepository.findByEmail(email.trim().toLowerCase());
    }

    public boolean verifyPassword(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }

    public GoogleUser syncGoogleUser(GoogleAuthRequest req) {
        String email = req.email().trim().toLowerCase();
        String name = (req.name() != null && !req.name().isBlank())
                ? req.name().trim()
                : email.split("@")[0];

        GoogleUser user = googleUserRepository.findByEmail(email)
                .map(existing -> {
                    if (existing.getName() == null ||
                        existing.getName().isBlank()) {
                        existing.setName(name);
                    }
                    if (existing.getPicture() == null ||
                        existing.getPicture().isBlank()) {
                        existing.setPicture(req.picture());
                    }
                    existing.setLastLogin(LocalDateTime.now());
                    return existing;
                })
                .orElseGet(() -> new GoogleUser(name, email, req.picture()));

        GoogleUser saved = googleUserRepository.save(user);
        invalidateUsersCache();
        return saved;
    }

    public AuthResponse updateProfile(UpdateProfileRequest req) {
        String email = req.email().trim().toLowerCase();
        String requestedName = req.name() != null ? req.name().trim() : "";

        var standardOpt = userRepository.findByEmail(email);
        if (standardOpt.isPresent()) {
            User user = standardOpt.get();
            if (!requestedName.isBlank() &&
                !requestedName.equals(user.getFullName())) {
                String blockMsg = getNameChangeCooldownMessage(
                    user.getNameUpdatedAt()
                );
                if (blockMsg != null) {
                    return new AuthResponse(false, blockMsg, null);
                }
                user.setFullName(requestedName);
                user.setNameUpdatedAt(LocalDateTime.now());
            }
            applyStandardProfileFields(user, req);
            User saved = userRepository.save(user);
            invalidateUsersCache();
            return new AuthResponse(
                true,
                "Profile updated.",
                AuthResponse.UserData.fromUser(saved)
            );
        }

        var googleOpt = googleUserRepository.findByEmail(email);
        if (googleOpt.isPresent()) {
            GoogleUser user = googleOpt.get();
            if (!requestedName.isBlank() &&
                !requestedName.equals(user.getName())) {
                String blockMsg = getNameChangeCooldownMessage(
                    user.getNameUpdatedAt()
                );
                if (blockMsg != null) {
                    return new AuthResponse(false, blockMsg, null);
                }
                user.setName(requestedName);
                user.setNameUpdatedAt(LocalDateTime.now());
            }
            applyGoogleProfileFields(user, req);
            GoogleUser saved = googleUserRepository.save(user);
            invalidateUsersCache();
            return new AuthResponse(
                true,
                "Profile updated.",
                AuthResponse.UserData.fromGoogleUser(saved)
            );
        }

        return null;
    }

    private void applyStandardProfileFields(User user,
                                            UpdateProfileRequest req) {
        if (req.picture() != null) user.setPicture(req.picture());
        if (req.phone() != null) user.setPhone(req.phone());
        if (req.gender() != null) user.setGender(req.gender());
        if (req.dob() != null) user.setDob(req.dob());
        if (req.nationality() != null) user.setNationality(req.nationality());
        if (req.maritalStatus() != null) {
            user.setMaritalStatus(req.maritalStatus());
        }
        if (req.city() != null) user.setCity(req.city());
        if (req.state() != null) user.setState(req.state());
        if (req.identityType() != null) {
            user.setIdentityType(req.identityType());
        }
        if (req.identityNumber() != null) {
            user.setIdentityNumber(req.identityNumber());
        }
    }

    private void applyGoogleProfileFields(GoogleUser user,
                                          UpdateProfileRequest req) {
        if (req.picture() != null) user.setPicture(req.picture());
        if (req.phone() != null) user.setPhone(req.phone());
        if (req.gender() != null) user.setGender(req.gender());
        if (req.dob() != null) user.setDob(req.dob());
        if (req.nationality() != null) user.setNationality(req.nationality());
        if (req.maritalStatus() != null) {
            user.setMaritalStatus(req.maritalStatus());
        }
        if (req.city() != null) user.setCity(req.city());
        if (req.state() != null) user.setState(req.state());
        if (req.identityType() != null) {
            user.setIdentityType(req.identityType());
        }
        if (req.identityNumber() != null) {
            user.setIdentityNumber(req.identityNumber());
        }
    }

    public String getNameChangeCooldownMessage(LocalDateTime lastChanged) {
        if (lastChanged == null) return null;
        LocalDateTime nextAllowed = lastChanged.plusDays(NAME_CHANGE_DAYS);
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(nextAllowed)) {
            long daysLeft = Math.max(
                1,
                ChronoUnit.DAYS.between(now, nextAllowed) + 1
            );
            return "You can change your name again in " + daysLeft + " day(s).";
        }
        return null;
    }
}
