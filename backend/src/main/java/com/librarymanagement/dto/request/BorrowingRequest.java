package com.librarymanagement.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/**
 * Payload for borrowing a book to a member.
 */
public record BorrowingRequest(
        @NotNull(message = "bookId is required")
        Long bookId,

        @NotNull(message = "memberId is required")
        Long memberId,

        @NotNull(message = "dueDate is required")
        @Future(message = "dueDate must be a future date")
        LocalDate dueDate
) {
}
