package com.librarymanagement.dto.response;

/**
 * Dashboard counters, calculated from the database on every request.
 */
public record DashboardStatsResponse(
        long totalBooks,
        long totalCopies,
        long availableCopies,
        long borrowedCopies,
        long totalMembers,
        long activeBorrowings,
        long overdueBorrowings
) {
}
