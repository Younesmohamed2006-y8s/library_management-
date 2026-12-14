package com.librarymanagement.entity;

import java.time.LocalDate;

/**
 * Lifecycle of a borrowing. The value is never stored in the database:
 * it is derived from {@code dueDate} and {@code returnDate}.
 */
public enum BorrowingStatus {

    /** On loan and not yet due. */
    ACTIVE,

    /** On loan and past the due date. */
    OVERDUE,

    /** The copy came back. */
    RETURNED;

    /**
     * Derive the status of a record.
     *
     * @param dueDate    agreed return date
     * @param returnDate actual return date, {@code null} while still on loan
     * @param today      date used for the overdue comparison
     */
    public static BorrowingStatus derive(LocalDate dueDate, LocalDate returnDate, LocalDate today) {
        if (returnDate != null) {
            return RETURNED;
        }
        return dueDate.isBefore(today) ? OVERDUE : ACTIVE;
    }
}
