package com.librarymanagement.service;

import com.librarymanagement.dto.request.BorrowingRequest;
import com.librarymanagement.dto.response.BorrowingResponse;
import com.librarymanagement.dto.response.PageResponse;
import com.librarymanagement.entity.Book;
import com.librarymanagement.entity.Borrowing;
import com.librarymanagement.entity.BorrowingStatus;
import com.librarymanagement.entity.Member;
import com.librarymanagement.exception.BadRequestException;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.exception.NotFoundException;
import com.librarymanagement.mapper.BorrowingMapper;
import com.librarymanagement.repository.BookRepository;
import com.librarymanagement.repository.BorrowingRepository;
import com.librarymanagement.repository.MemberRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Set;

/**
 * Circulation business rules:
 *
 * <ul>
 *   <li>a book can only be borrowed while copies are available</li>
 *   <li>borrowing decreases availableCopies, returning increases it</li>
 *   <li>a borrowing can only be returned once</li>
 *   <li>status (ACTIVE / OVERDUE / RETURNED) is always derived</li>
 * </ul>
 *
 * Both mutating operations run inside one database transaction and lock the
 * book row, so availability and records can never drift apart.
 */
@Service
public class BorrowingService {

    private static final Set<String> VALID_STATUSES = Set.of("ACTIVE", "OVERDUE", "RETURNED");

    private final BorrowingRepository borrowingRepository;
    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;

    public BorrowingService(BorrowingRepository borrowingRepository,
                            BookRepository bookRepository,
                            MemberRepository memberRepository) {
        this.borrowingRepository = borrowingRepository;
        this.bookRepository = bookRepository;
        this.memberRepository = memberRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<BorrowingResponse> getAll(String search, String status, int page, int size) {
        Page<Borrowing> result = borrowingRepository.search(
                BookService.blankToNull(search),
                normalizeStatus(status),
                LocalDate.now(),
                PageRequest.of(BookService.validatePage(page), BookService.validateSize(size))
        );
        return PageResponse.from(result, result.getContent().stream()
                .map(BorrowingMapper::toResponse)
                .toList());
    }

    @Transactional(readOnly = true)
    public BorrowingResponse getById(Long id) {
        return BorrowingMapper.toResponse(findBorrowing(id));
    }

    /**
     * Lend one copy of a book to a member.
     */
    @Transactional
    public BorrowingResponse create(BorrowingRequest request) {
        // Lock the book row so concurrent borrows cannot oversell copies.
        Book book = bookRepository.findByIdForUpdate(request.bookId())
                .orElseThrow(() -> new NotFoundException("Book", request.bookId()));

        Member member = memberRepository.findById(request.memberId())
                .orElseThrow(() -> new NotFoundException("Member", request.memberId()));

        if (book.getAvailableCopies() <= 0) {
            throw new ConflictException(
                    "No available copies of '" + book.getTitle() + "' remain");
        }

        book.setAvailableCopies(book.getAvailableCopies() - 1);

        Borrowing borrowing = new Borrowing(book, member, LocalDate.now(), request.dueDate());
        Borrowing saved = borrowingRepository.save(borrowing);

        return BorrowingMapper.toResponse(saved);
    }

    /**
     * Hand a copy back: marks the record returned and restores availability.
     */
    @Transactional
    public BorrowingResponse returnBook(Long id) {
        // Lock the record first: a copy can never be returned twice, even
        // when two requests arrive at the same moment.
        Borrowing borrowing = borrowingRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Borrowing", id));

        if (borrowing.isReturned()) {
            throw new ConflictException("This borrowing has already been returned");
        }

        // Then lock the book row, the same lock every borrow takes, so
        // availability changes of one title always serialise.
        Book book = bookRepository.findByIdForUpdate(borrowing.getBook().getId())
                .orElseThrow(() -> new NotFoundException("Book", borrowing.getBook().getId()));

        borrowing.markReturned(LocalDate.now());
        book.setAvailableCopies(book.getAvailableCopies() + 1);

        borrowingRepository.save(borrowing);
        bookRepository.save(book);

        return BorrowingMapper.toResponse(borrowing);
    }

    private Borrowing findBorrowing(Long id) {
        return borrowingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Borrowing", id));
    }

    /**
     * Accepts ALL / ACTIVE / OVERDUE / RETURNED (any case) and maps
     * blank or ALL to "no filter".
     */
    static String normalizeStatus(String status) {
        if (status == null || status.isBlank() || status.trim().equalsIgnoreCase("ALL")) {
            return null;
        }
        String normalized = status.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalized)) {
            throw new BadRequestException(
                    "Invalid status '" + status + "'. Allowed values: ALL, ACTIVE, OVERDUE, RETURNED");
        }
        return normalized;
    }

    /** Exposed for tests and documentation. */
    public static BorrowingStatus statusOf(Borrowing borrowing) {
        return BorrowingStatus.derive(borrowing.getDueDate(), borrowing.getReturnDate(), LocalDate.now());
    }
}
