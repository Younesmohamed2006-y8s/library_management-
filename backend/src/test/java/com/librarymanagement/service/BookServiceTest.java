package com.librarymanagement.service;

import com.librarymanagement.dto.request.BookRequest;
import com.librarymanagement.dto.response.BookResponse;
import com.librarymanagement.entity.Book;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.exception.NotFoundException;
import com.librarymanagement.repository.BookRepository;
import com.librarymanagement.repository.BorrowingRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Book business rules: creation, duplicate ISBN, updates and
 * deletion guards.
 */
@ExtendWith(MockitoExtension.class)
class BookServiceTest {

    @Mock
    private BookRepository bookRepository;

    @Mock
    private BorrowingRepository borrowingRepository;

    @InjectMocks
    private BookService bookService;

    private BookRequest request(String isbn, int totalCopies) {
        return new BookRequest(
                "Clean Code",
                "Robert C. Martin",
                isbn,
                "Programming",
                "Prentice Hall",
                2008,
                totalCopies,
                "A book about clean coding practices.",
                ""
        );
    }

    @Test
    void createBook_savesNewBookWithAllCopiesAvailable() {
        when(bookRepository.existsByIsbn("9780132350884")).thenReturn(false);
        when(bookRepository.save(any(Book.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BookResponse response = bookService.create(request("9780132350884", 5));

        assertThat(response.title()).isEqualTo("Clean Code");
        assertThat(response.isbn()).isEqualTo("9780132350884");
        assertThat(response.totalCopies()).isEqualTo(5);
        // A brand new book is fully available - availability is backend-owned.
        assertThat(response.availableCopies()).isEqualTo(5);
        verify(bookRepository).save(any(Book.class));
    }

    @Test
    void createBook_rejectsDuplicateIsbn() {
        when(bookRepository.existsByIsbn("9780132350884")).thenReturn(true);

        assertThatThrownBy(() -> bookService.create(request("9780132350884", 5)))
                .isInstanceOf(ConflictException.class)
                .hasMessage("ISBN already exists");

        verify(bookRepository, never()).save(any());
    }

    @Test
    void updateBook_changesDetailsAndKeepsBorrowedCopiesConsistent() {
        Book existing = new Book("Old Title", "Old Author", "111", null, null, null, 5, null, null);
        existing.setAvailableCopies(3); // 2 copies are out with members

        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(existing));
        when(bookRepository.existsByIsbnAndIdNot("111", 1L)).thenReturn(false);
        when(borrowingRepository.countByBookIdAndReturnDateIsNull(1L)).thenReturn(2L);
        when(bookRepository.save(any(Book.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BookRequest update = new BookRequest(
                "New Title", "New Author", "111", "Science", "Publisher", 2021, 7, null, null);
        BookResponse response = bookService.update(1L, update);

        assertThat(response.title()).isEqualTo("New Title");
        assertThat(response.totalCopies()).isEqualTo(7);
        // 7 total - 2 still borrowed = 5 available
        assertThat(response.availableCopies()).isEqualTo(5);
        verify(bookRepository).save(any(Book.class));
    }

    @Test
    void updateBook_rejectsTotalCopiesBelowBorrowedCopies() {
        Book existing = new Book("Title", "Author", "111", null, null, null, 5, null, null);
        existing.setAvailableCopies(2); // 3 copies are borrowed

        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(existing));
        when(bookRepository.existsByIsbnAndIdNot("111", 1L)).thenReturn(false);
        when(borrowingRepository.countByBookIdAndReturnDateIsNull(1L)).thenReturn(3L);

        BookRequest update = new BookRequest(
                "Title", "Author", "111", null, null, null, 2, null, null);

        assertThatThrownBy(() -> bookService.update(1L, update))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("currently borrowed");

        verify(bookRepository, never()).save(any());
    }

    @Test
    void deleteBook_withActiveBorrowings_isRejected() {
        Book existing = new Book("Title", "Author", "111", null, null, null, 5, null, null);
        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(existing));
        when(borrowingRepository.existsByBookIdAndReturnDateIsNull(1L)).thenReturn(true);

        assertThatThrownBy(() -> bookService.delete(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("active borrowings");

        verify(bookRepository, never()).delete(any());
    }

    @Test
    void deleteBook_withReturnedHistory_removesHistoryAndBook() {
        Book existing = new Book("Title", "Author", "111", null, null, null, 5, null, null);
        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(existing));
        when(borrowingRepository.existsByBookIdAndReturnDateIsNull(1L)).thenReturn(false);

        bookService.delete(1L);

        verify(borrowingRepository).deleteByBookId(1L);
        verify(bookRepository).delete(existing);
    }

    @Test
    void deleteBook_withoutActiveBorrowings_removesBook() {
        Book existing = new Book("Title", "Author", "111", null, null, null, 5, null, null);
        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(existing));
        when(borrowingRepository.existsByBookIdAndReturnDateIsNull(1L)).thenReturn(false);

        bookService.delete(1L);

        verify(bookRepository).delete(existing);
    }

    @Test
    void getById_unknownBook_throwsNotFound() {
        when(bookRepository.findById(anyLong())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookService.getById(99L))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Book not found");
    }
}
