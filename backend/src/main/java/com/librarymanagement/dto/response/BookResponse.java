package com.librarymanagement.dto.response;

/**
 * Book representation returned by the API.
 */
public record BookResponse(
        Long id,
        String title,
        String author,
        String isbn,
        String category,
        String publisher,
        Integer publicationYear,
        int totalCopies,
        int availableCopies,
        String description,
        String coverUrl
) {
}
