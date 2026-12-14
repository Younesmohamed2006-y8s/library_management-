package com.librarymanagement.service;

import com.librarymanagement.dto.request.BorrowingRequest;
import com.librarymanagement.dto.response.BorrowingResponse;
import com.librarymanagement.entity.Book;
import com.librarymanagement.entity.Borrowing;
import com.librarymanagement.entity.Member;
import com.librarymanagement.exception.BadRequestException;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.exception.NotFoundException;
import com.librarymanagement.repository.BookRepository;
import com.librarymanagement.repository.BorrowingRepository;
import com.librarymanagement.repository.MemberRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Circulation rules: borrowing, availability changes, returns and
 * duplicate-return prevention.
 */
@ExtendWith(MockitoExtension.class)
class BorrowingServiceTest {

    @Mock
    private BorrowingRepository borrowingRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private MemberRepository memberRepository;

    @InjectMocks
    private BorrowingService borrowingService;

    private Book bookWithCopies(int available) {
        Book book = new Book("Clean Code", "Robert C. Martin", "9780132350884",
                "Programming", "Prentice Hall", 2008, 5, null, null);
        book.setAvailableCopies(available);
        return book;
    }

    private Member member() {
        return new Member("Ahmed Mohamed", "ahmed@example.com", "01012345678", "Assiut, Egypt");
    }

    @Test
    void borrowBook_decreasesAvailabilityAndCreatesActiveRecord() {
        Book book = bookWithCopies(2);
        Member member = member();

        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(book));
        when(memberRepository.findById(2L)).thenReturn(Optional.of(member));
        when(borrowingRepository.save(any(Borrowing.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BorrowingRequest request = new BorrowingRequest(1L, 2L, LocalDate.now().plusDays(14));
        BorrowingResponse response = borrowingService.create(request);

        assertThat(book.getAvailableCopies()).isEqualTo(1); // one copy went out
        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.bookTitle()).isEqualTo("Clean Code");
        assertThat(response.memberName()).isEqualTo("Ahmed Mohamed");
        assertThat(response.borrowDate()).isEqualTo(LocalDate.now());
        assertThat(response.returnDate()).isNull();
        verify(borrowingRepository).save(any(Borrowing.class));
    }

    @Test
    void borrowBook_whenNoCopiesAvailable_isRejected() {
        Book book = bookWithCopies(0);
        Member member = member();

        when(bookRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(book));
        when(memberRepository.findById(2L)).thenReturn(Optional.of(member));

        BorrowingRequest request = new BorrowingRequest(1L, 2L, LocalDate.now().plusDays(14));

        assertThatThrownBy(() -> borrowingService.create(request))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("No available copies");

        verify(borrowingRepository, never()).save(any());
        assertThat(book.getAvailableCopies()).isZero();
    }

    @Test
    void borrowBook_whenBookDoesNotExist_throwsNotFound() {
        when(bookRepository.findByIdForUpdate(404L)).thenReturn(Optional.empty());

        BorrowingRequest request = new BorrowingRequest(404L, 2L, LocalDate.now().plusDays(14));

        assertThatThrownBy(() -> borrowingService.create(request))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Book not found");
    }

    @Test
    void returnBook_restoresAvailabilityAndMarksReturned() {
        Book book = bookWithCopies(3);
        Member member = member();
        Borrowing borrowing = new Borrowing(book, member,
                LocalDate.now().minusDays(2), LocalDate.now().plusDays(12));

        when(borrowingRepository.findByIdForUpdate(9L)).thenReturn(Optional.of(borrowing));
        // The fixture book was never persisted, so it carries no id -
        // match whatever key the service looks it up with.
        when(bookRepository.findByIdForUpdate(any())).thenReturn(Optional.of(book));
        when(borrowingRepository.save(any(Borrowing.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bookRepository.save(any(Book.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BorrowingResponse response = borrowingService.returnBook(9L);

        assertThat(borrowing.getReturnDate()).isEqualTo(LocalDate.now());
        assertThat(book.getAvailableCopies()).isEqualTo(4); // copy came back
        assertThat(response.status()).isEqualTo("RETURNED");
        verify(bookRepository).save(book);
    }

    @Test
    void returnBook_twice_isRejected() {
        Book book = bookWithCopies(4);
        Member member = member();
        Borrowing borrowing = new Borrowing(book, member,
                LocalDate.now().minusDays(10), LocalDate.now().plusDays(4));
        borrowing.markReturned(LocalDate.now().minusDays(1)); // already returned

        when(borrowingRepository.findByIdForUpdate(9L)).thenReturn(Optional.of(borrowing));

        assertThatThrownBy(() -> borrowingService.returnBook(9L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already been returned");

        verify(bookRepository, never()).save(any());
        verify(borrowingRepository, never()).save(any());
    }

    @Test
    void getAll_rejectsUnknownStatusFilter() {
        assertThatThrownBy(() -> borrowingService.getAll(null, "UNKNOWN", 0, 10))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Allowed values: ALL, ACTIVE, OVERDUE, RETURNED");
    }

    @Test
    void normalizeStatus_acceptsAllAndIsCaseInsensitive() {
        assertThat(BorrowingService.normalizeStatus(null)).isNull();
        assertThat(BorrowingService.normalizeStatus("")).isNull();
        assertThat(BorrowingService.normalizeStatus("ALL")).isNull();
        assertThat(BorrowingService.normalizeStatus("active")).isEqualTo("ACTIVE");
        assertThat(BorrowingService.normalizeStatus("Returned")).isEqualTo("RETURNED");
    }
}
