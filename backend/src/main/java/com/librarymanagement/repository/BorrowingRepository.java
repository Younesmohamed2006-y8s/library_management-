package com.librarymanagement.repository;

import com.librarymanagement.entity.Borrowing;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface BorrowingRepository extends JpaRepository<Borrowing, Long> {

    /**
     * Pessimistic lock used while returning a book: two concurrent returns
     * of the same record serialise here, so a copy can never be handed back
     * twice.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Borrowing b WHERE b.id = :id")
    Optional<Borrowing> findByIdForUpdate(@Param("id") Long id);

    /** A book still out with a member. */
    boolean existsByBookIdAndReturnDateIsNull(Long bookId);

    /** How many copies of a book are currently borrowed. */
    long countByBookIdAndReturnDateIsNull(Long bookId);

    /** A member who still has a book. */
    boolean existsByMemberIdAndReturnDateIsNull(Long memberId);

    /**
     * Removes a book's loan records (only reachable when none are active).
     * borrowings.book_id is FK RESTRICT, so the returned history has to go
     * in the same transaction as the book itself.
     */
    @Modifying
    @Query("DELETE FROM Borrowing b WHERE b.book.id = :bookId")
    void deleteByBookId(@Param("bookId") Long bookId);

    /** Removes a member's loan records (only reachable when none are active). */
    @Modifying
    @Query("DELETE FROM Borrowing b WHERE b.member.id = :memberId")
    void deleteByMemberId(@Param("memberId") Long memberId);

    /**
     * Paginated borrowing search.
     *
     * @param search matches book title or member name (case-insensitive), may be null
     * @param status ALL / ACTIVE / OVERDUE / RETURNED, may be null (same as ALL)
     * @param today  used to decide whether a record is overdue
     */
    @Query("""
            SELECT b FROM Borrowing b
            JOIN b.book bk
            JOIN b.member m
            WHERE (:search IS NULL
                   OR LOWER(bk.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(m.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:status IS NULL
                   OR :status = 'ALL'
                   OR (:status = 'RETURNED' AND b.returnDate IS NOT NULL)
                   OR (:status = 'ACTIVE' AND b.returnDate IS NULL AND b.dueDate >= :today)
                   OR (:status = 'OVERDUE' AND b.returnDate IS NULL AND b.dueDate < :today))
            ORDER BY b.borrowDate DESC, b.id DESC
            """)
    Page<Borrowing> search(@Param("search") String search,
                           @Param("status") String status,
                           @Param("today") LocalDate today,
                           Pageable pageable);

    @Query("SELECT COUNT(b) FROM Borrowing b WHERE b.returnDate IS NULL AND b.dueDate >= :today")
    long countActive(@Param("today") LocalDate today);

    @Query("SELECT COUNT(b) FROM Borrowing b WHERE b.returnDate IS NULL AND b.dueDate < :today")
    long countOverdue(@Param("today") LocalDate today);
}
