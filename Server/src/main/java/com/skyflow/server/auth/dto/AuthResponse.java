package com.skyflow.server.auth.dto;

import com.skyflow.server.auth.GoogleUser;
import com.skyflow.server.auth.User;

public record AuthResponse(boolean success, String message, UserData user) {
    public record UserData(
            Long id,
            String name,
            String email,
            String picture,
            String phone,
            String gender,
            String dob,
            String nationality,
            String maritalStatus,
            String city,
            String state,
            String identityType,
            String identityNumber,
            String nameUpdatedAt
    ) {
        public static UserData fromUser(User u) {
            String nameUpdated = u.getNameUpdatedAt() != null
                    ? u.getNameUpdatedAt().toString() : null;
            return new UserData(
                    u.getId(), u.getFullName(), u.getEmail(),
                    u.getPicture(), u.getPhone(),
                    u.getGender(), u.getDob(), u.getNationality(),
                    u.getMaritalStatus(), u.getCity(), u.getState(),
                    u.getIdentityType(), u.getIdentityNumber(),
                    nameUpdated
            );
        }

        public static UserData fromGoogleUser(GoogleUser g) {
            String nameUpdated = g.getNameUpdatedAt() != null
                    ? g.getNameUpdatedAt().toString() : null;
            return new UserData(
                    g.getId(), g.getName(), g.getEmail(),
                    g.getPicture(), g.getPhone(),
                    g.getGender(), g.getDob(), g.getNationality(),
                    g.getMaritalStatus(), g.getCity(), g.getState(),
                    g.getIdentityType(), g.getIdentityNumber(),
                    nameUpdated
            );
        }
    }
}
