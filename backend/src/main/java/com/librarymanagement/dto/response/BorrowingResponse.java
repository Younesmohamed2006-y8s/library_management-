package com.librarymanagement.dto.response;

import java.time.LocalDate;

/**
 * Borrowing record returned by the API.
 *
 * {@code status} is derived by the backend:
 * ACTIVE (on loan, not yet due), OVERDUE (past due, not returned)
 * or RETURNED.
 *
 * {@code bookAuthor} and {@code memberEmail} are convenience fields so the
 * frontend can show richer rows without extra requests.
 */
public record BorrowingResponse(
        Long id,
        Long bookId,
        String bookTitle,
        String bookAuthor,
        Long memberId,
        String memberName,
        String memberEmail,
        LocalDate borrowDate,
        LocalDate dueDate,
        LocalDate returnDate,
        String status
) {
}
