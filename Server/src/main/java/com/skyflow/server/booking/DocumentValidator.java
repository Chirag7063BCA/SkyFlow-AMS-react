package com.skyflow.server.booking;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

public final class DocumentValidator {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final Pattern AADHAAR_PATTERN = Pattern.compile("^[2-9][0-9]{11}$");
    private static final Pattern PASSPORT_PATTERN = Pattern.compile("^[A-Z0-9]{6,20}$");
    private static final Pattern ALL_SAME_CHAR = Pattern.compile("^(.)\\1+$");
    private static final Pattern AT_LEAST_TWO_DIGITS = Pattern.compile(".*\\d.*\\d.*");
    private static final Set<String> TRIVIAL_SEQUENCES = Set.of(
            "012345", "123456", "234567", "345678", "456789",
            "1234567", "12345678", "123456789", "0123456789",
            "987654", "876543", "765432", "654321", "543210",
            "987654321", "9876543210");

    private static final int[][] VERHOEFF_D = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9},
            {1, 2, 3, 4, 0, 6, 7, 8, 9, 5},
            {2, 3, 4, 0, 1, 7, 8, 9, 5, 6},
            {3, 4, 0, 1, 2, 8, 9, 5, 6, 7},
            {4, 0, 1, 2, 3, 9, 5, 6, 7, 8},
            {5, 9, 8, 7, 6, 0, 4, 3, 2, 1},
            {6, 5, 9, 8, 7, 1, 0, 4, 3, 2},
            {7, 6, 5, 9, 8, 2, 1, 0, 4, 3},
            {8, 7, 6, 5, 9, 3, 2, 1, 0, 4},
            {9, 8, 7, 6, 5, 4, 3, 2, 1, 0}
    };

    private static final int[][] VERHOEFF_P = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9},
            {1, 5, 7, 6, 2, 8, 3, 0, 9, 4},
            {5, 8, 0, 3, 7, 9, 6, 1, 4, 2},
            {8, 9, 1, 6, 0, 4, 3, 5, 2, 7},
            {9, 4, 5, 3, 1, 2, 6, 8, 7, 0},
            {4, 2, 8, 6, 5, 7, 3, 9, 0, 1},
            {2, 7, 9, 3, 8, 0, 6, 4, 1, 5},
            {7, 0, 4, 6, 9, 1, 3, 2, 5, 8}
    };

    private DocumentValidator() {}

    public static void validateBookingDocuments(
            String primaryType,
            String primaryNumber,
            String travellersJson) {
        if (travellersJson != null && !travellersJson.isBlank()) {
            try {
                JsonNode root = MAPPER.readTree(travellersJson);
                if (root.isArray() && !root.isEmpty()) {
                    for (int i = 0; i < root.size(); i++) {
                        JsonNode node = root.get(i);
                        String type = node.path("identityType").asText("");
                        String num = node.path("identityNumber").asText("");
                        validateSingle(type, num, "Adult " + (i + 1));
                    }
                    return;
                }
            } catch (IllegalArgumentException ex) {
                throw ex;
            } catch (Exception ex) {
                throw new IllegalArgumentException("Invalid traveller details payload.");
            }
        }
        if (primaryType != null && !primaryType.isBlank()) {
            validateSingle(primaryType, primaryNumber, "Traveller");
        }
    }

    public static void validateSingle(String type, String number, String label) {
        String docType = type == null ? "" : type.trim().toLowerCase(Locale.ROOT);
        String clean = number == null ? "" : number.replaceAll("\\s+", "").toUpperCase(Locale.ROOT);

        if ("aadhaar".equals(docType)) {
            if (!AADHAAR_PATTERN.matcher(clean).matches()
                    || ALL_SAME_CHAR.matcher(clean).matches()
                    || !isValidVerhoeff(clean)) {
                throw new IllegalArgumentException(
                        label + ": Invalid Aadhaar number. Enter a valid 12-digit Aadhaar.");
            }
            return;
        }

        if ("passport".equals(docType)) {
            if (!PASSPORT_PATTERN.matcher(clean).matches()
                    || !AT_LEAST_TWO_DIGITS.matcher(clean).matches()
                    || ALL_SAME_CHAR.matcher(clean).matches()
                    || TRIVIAL_SEQUENCES.contains(clean)) {
                throw new IllegalArgumentException(
                        label + ": Invalid Passport number.");
            }
            return;
        }

        throw new IllegalArgumentException(label + ": Valid Aadhaar or Passport ID is required.");
    }

    public static boolean isValidVerhoeff(String number) {
        if (number == null || !number.chars().allMatch(Character::isDigit)) {
            return false;
        }
        int checksum = 0;
        for (int i = 0; i < number.length(); i++) {
            int digit = number.charAt(number.length() - 1 - i) - '0';
            checksum = VERHOEFF_D[checksum][VERHOEFF_P[i % 8][digit]];
        }
        return checksum == 0;
    }
}
