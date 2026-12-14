package com.librarymanagement.service;

import com.librarymanagement.dto.response.DashboardStatsResponse;
import com.librarymanagement.repository.BookRepository;
import com.librarymanagement.repository.BorrowingRepository;
import com.librarymanagement.repository.MemberRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Dashboard counters. Every number is calculated from the database on
 * each request - nothing is cached or hardcoded.
 */
@Service
public class DashboardService {

    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;
    private final BorrowingRepository borrowingRepository;

    public DashboardService(BookRepository bookRepository,
                            MemberRepository memberRepository,
                            BorrowingRepository borrowingRepository) {
        this.bookRepository = bookRepository;
        this.memberRepository = memberRepository;
        this.borrowingRepository = borrowingRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats() {
        LocalDate today = LocalDate.now();

        long totalBooks = bookRepository.count();
        long totalCopies = bookRepository.sumTotalCopies();
        long availableCopies = bookRepository.sumAvailableCopies();
        long borrowedCopies = totalCopies - availableCopies;
        long totalMembers = memberRepository.count();
        long activeBorrowings = borrowingRepository.countActive(today);
        long overdueBorrowings = borrowingRepository.countOverdue(today);

        return new DashboardStatsResponse(
                totalBooks,
                totalCopies,
                availableCopies,
                borrowedCopies,
                totalMembers,
                activeBorrowings,
                overdueBorrowings
        );
    }
}
