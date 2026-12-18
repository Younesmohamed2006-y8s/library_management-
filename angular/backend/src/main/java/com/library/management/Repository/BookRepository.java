package com.library.management.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.library.management.model.Book;

public interface BookRepository extends JpaRepository<Book, Integer> {

    Optional<Book> findByIsbnIgnoreCase(String isbn);

    List<Book> findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCaseOrIsbnContainingIgnoreCaseOrCategoryContainingIgnoreCase(
            String title, String author, String isbn, String category);
}
