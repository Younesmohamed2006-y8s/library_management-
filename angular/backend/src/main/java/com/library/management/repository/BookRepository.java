package com.library.management.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.library.management.entity.Book;

public interface BookRepository extends JpaRepository<Book, Long> {

    Optional<Book> findByIsbnIgnoreCase(String isbn);

    boolean existsByIsbnIgnoreCase(String isbn);

    @Query("select b from Book b where "
            + "lower(b.title) like lower(concat('%', :q, '%')) "
            + "or lower(coalesce(b.author, '')) like lower(concat('%', :q, '%')) "
            + "or lower(coalesce(b.isbn, '')) like lower(concat('%', :q, '%')) "
            + "or lower(coalesce(b.category, '')) like lower(concat('%', :q, '%')) "
            + "order by b.id")
    List<Book> search(@Param("q") String q);
}
