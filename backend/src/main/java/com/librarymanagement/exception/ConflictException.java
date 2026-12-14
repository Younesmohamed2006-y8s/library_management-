package com.librarymanagement.exception;

/**
 * Thrown when a request conflicts with current data, for example a
 * duplicate ISBN or deleting a book that is still on loan (HTTP 409).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
