package com.librarymanagement.mapper;

import com.librarymanagement.dto.response.BorrowingResponse;
import com.librarymanagement.entity.Borrowing;
import com.librarymanagement.entity.BorrowingStatus;

import java.time.LocalDate;

/**
 * Converts {@link Borrowing} entities into borrowing DTOs.
 */
public final class BorrowingMapper {

    private BorrowingMapper() {
    }

    public static BorrowingResponse toResponse(Borrowing borrowing) {
        LocalDate today = LocalDate.now();
        BorrowingStatus status = BorrowingStatus.derive(
                borrowing.getDueDate(), borrowing.getReturnDate(), today);

        return new BorrowingResponse(
                borrowing.getId(),
                borrowing.getBook().getId(),
                borrowing.getBook().getTitle(),
                borrowing.getBook().getAuthor(),
                borrowing.getMember().getId(),
                borrowing.getMember().getFullName(),
                borrowing.getMember().getEmail(),
                borrowing.getBorrowDate(),
                borrowing.getDueDate(),
                borrowing.getReturnDate(),
                status.name()
        );
    }
}
