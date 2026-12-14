package com.librarymanagement.mapper;

import com.librarymanagement.dto.request.BookRequest;
import com.librarymanagement.dto.response.BookResponse;
import com.librarymanagement.entity.Book;

/**
 * Converts between {@link Book} entities and book DTOs.
 */
public final class BookMapper {

    private BookMapper() {
    }

    public static BookResponse toResponse(Book book) {
        return new BookResponse(
                book.getId(),
                book.getTitle(),
                book.getAuthor(),
                book.getIsbn(),
                book.getCategory(),
                book.getPublisher(),
                book.getPublicationYear(),
                book.getTotalCopies(),
                book.getAvailableCopies(),
                book.getDescription(),
                book.getCoverUrl()
        );
    }

    /**
     * Apply a request payload onto an existing entity (used for updates).
     * {@code availableCopies} is never touched here.
     */
    public static void apply(BookRequest request, Book book) {
        book.setTitle(request.title());
        book.setAuthor(request.author());
        book.setIsbn(request.isbn());
        book.setCategory(request.category());
        book.setPublisher(request.publisher());
        book.setPublicationYear(request.publicationYear());
        book.setTotalCopies(request.totalCopies());
        book.setDescription(request.description());
        book.setCoverUrl(request.coverUrl());
    }

    public static Book toEntity(BookRequest request) {
        return new Book(
                request.title(),
                request.author(),
                request.isbn(),
                request.category(),
                request.publisher(),
                request.publicationYear(),
                request.totalCopies(),
                request.description(),
                request.coverUrl()
        );
    }
}
