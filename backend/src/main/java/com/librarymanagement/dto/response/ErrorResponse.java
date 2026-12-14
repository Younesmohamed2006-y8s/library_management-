package com.librarymanagement.dto.response;

/**
 * Uniform error body for every failed request.
 */
public record ErrorResponse(
        String timestamp,
        int status,
        String error,
        String message,
        String path
) {
}
