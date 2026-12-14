package com.librarymanagement.repository;

import com.librarymanagement.entity.Book;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BookRepository extends JpaRepository<Book, Long> {

    boolean existsByIsbn(String isbn);

    boolean existsByIsbnAndIdNot(String isbn, Long id);

    /**
     * Pessimistic lock used while borrowing/returning so two requests
     * can never change availableCopies at the same time.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Book b WHERE b.id = :id")
    Optional<Book> findByIdForUpdate(@Param("id") Long id);

    /**
     * Paginated catalogue search.
     *
     * @param search   matches title, author or ISBN (case-insensitive), may be null
     * @param category exact category match (case-insensitive), may be null
     */
    @Query("""
            SELECT b FROM Book b
            WHERE (:search IS NULL
                   OR LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.author) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.isbn) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:category IS NULL OR LOWER(b.category) = LOWER(:category))
            ORDER BY b.title ASC
            """)
    Page<Book> search(@Param("search") String search,
                      @Param("category") String category,
                      Pageable pageable);

    @Query("SELECT COALESCE(SUM(b.totalCopies), 0) FROM Book b")
    long sumTotalCopies();

    @Query("SELECT COALESCE(SUM(b.availableCopies), 0) FROM Book b")
    long sumAvailableCopies();
}
