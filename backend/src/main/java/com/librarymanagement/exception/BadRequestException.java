package com.librarymanagement.exception;

/**
 * Thrown when the request itself is invalid, for example an unknown
 * status filter or an out-of-range page number (HTTP 400).
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
