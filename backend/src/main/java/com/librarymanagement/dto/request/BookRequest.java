package com.librarymanagement.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Payload for creating or updating a book.
 *
 * {@code availableCopies} is intentionally absent: it is managed by the
 * backend when books are borrowed or returned.
 */
public record BookRequest(
        @NotBlank(message = "title is required")
        @Size(max = 255, message = "title must be at most 255 characters")
        String title,

        @NotBlank(message = "author is required")
        @Size(max = 255, message = "author must be at most 255 characters")
        String author,

        @NotBlank(message = "isbn is required")
        @Size(max = 20, message = "isbn must be at most 20 characters")
        String isbn,

        @Size(max = 100, message = "category must be at most 100 characters")
        String category,

        @Size(max = 255, message = "publisher must be at most 255 characters")
        String publisher,

        @Min(value = 1000, message = "publicationYear must be a valid year")
        @Max(value = 2100, message = "publicationYear must be a valid year")
        Integer publicationYear,

        @NotNull(message = "totalCopies is required")
        @Min(value = 1, message = "totalCopies must be greater than zero")
        Integer totalCopies,

        @Size(max = 2000, message = "description must be at most 2000 characters")
        String description,

        @Size(max = 500, message = "coverUrl must be at most 500 characters")
        String coverUrl
) {
}
