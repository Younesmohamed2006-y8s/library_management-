package com.librarymanagement.dto.response;

import java.time.LocalDateTime;

/**
 * Member representation returned by the API.
 */
public record MemberResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        LocalDateTime createdAt
) {
}
