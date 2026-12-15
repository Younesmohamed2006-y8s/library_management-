package com.librarymanagement.service;

import com.librarymanagement.dto.request.BookRequest;
import com.librarymanagement.dto.response.BookResponse;
import com.librarymanagement.dto.response.PageResponse;
import com.librarymanagement.entity.Book;
import com.librarymanagement.exception.BadRequestException;
import com.librarymanagement.exception.ConflictException;
import com.librarymanagement.exception.NotFoundException;
import com.librarymanagement.mapper.BookMapper;
import com.librarymanagement.repository.BookRepository;
import com.librarymanagement.repository.BorrowingRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Book catalogue business rules:
 *
 * <ul>
 *   <li>ISBN must be unique</li>
 *   <li>totalCopies can never drop below the number of borrowed copies</li>
 *   <li>a book with active borrowings cannot be deleted</li>
 *   <li>availableCopies is owned by the backend</li>
 * </ul>
 */
@Service
public class BookService {

    /** Upper bound for {@code size} so a client cannot request the whole table at once. */
    static final int MAX_PAGE_SIZE = 1000;

    private final BookRepository bookRepository;
    private final BorrowingRepository borrowingRepository;

    public BookService(BookRepository bookRepository, BorrowingRepository borrowingRepository) {
        this.bookRepository = bookRepository;
        this.borrowingRepository = borrowingRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<BookResponse> getAll(String search, String category, int page, int size) {
        Page<Book> result = bookRepository.search(
                blankToNull(search),
                blankToNull(category),
                PageRequest.of(validatePage(page), validateSize(size))
        );
        return PageResponse.from(result, result.getContent().stream()
                .map(BookMapper::toResponse)
                .toList());
    }

    @Transactional(readOnly = true)
    public BookResponse getById(Long id) {
        return BookMapper.toResponse(findBook(id));
    }

    @Transactional
    public BookResponse create(BookRequest request) {
        if (bookRepository.existsByIsbn(request.isbn())) {
            throw new ConflictException("ISBN already exists");
        }
        Book saved = bookRepository.save(BookMapper.toEntity(request));
        return BookMapper.toResponse(saved);
    }

    @Transactional
    public BookResponse update(Long id, BookRequest request) {
        Book book = lockBook(id);

        if (bookRepository.existsByIsbnAndIdNot(request.isbn(), id)) {
            throw new ConflictException("ISBN already exists");
        }

        long borrowedCopies = borrowingRepository.countByBookIdAndReturnDateIsNull(id);
        if (request.totalCopies() < borrowedCopies) {
            throw new ConflictException(
                    "Cannot set totalCopies to " + request.totalCopies()
                            + " because " + borrowedCopies + " copies are currently borrowed");
        }

        BookMapper.apply(request, book);
        // Recalculate availability so borrowed copies are always preserved.
        book.setAvailableCopies(request.totalCopies() - (int) borrowedCopies);
        return BookMapper.toResponse(bookRepository.save(book));
    }

    @Transactional
    public void delete(Long id) {
        Book book = lockBook(id);
        if (borrowingRepository.existsByBookIdAndReturnDateIsNull(id)) {
            throw new ConflictException(
                    "Cannot delete book '" + book.getTitle()
                            + "' because it has active borrowings");
        }
        // Only returned history may remain (active ones are blocked above).
        // borrowings.book_id is FK RESTRICT, so those records are removed
        // in this same transaction together with the book.
        borrowingRepository.deleteByBookId(id);
        bookRepository.delete(book);
    }

    private Book findBook(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Book", id));
    }

    /**
     * Loads a book with a pessimistic lock. Every operation that changes
     * copies (update, delete) takes this lock first, so it always
     * serialises against concurrent borrows and returns.
     */
    private Book lockBook(Long id) {
        return bookRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Book", id));
    }

    static String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    static int validatePage(int page) {
        if (page < 0) {
            throw new BadRequestException("page must be zero or greater");
        }
        return page;
    }

    static int validateSize(int size) {
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        }
        return size;
    }
}
