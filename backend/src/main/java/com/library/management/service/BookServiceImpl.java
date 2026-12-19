package com.library.management.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.library.management.Repository.BookRepository;
import com.library.management.Repository.LoanRepository;
import com.library.management.model.Book;

@Service
@Transactional
public class BookServiceImpl implements BookService {

    private final BookRepository bookRepository;
    private final LoanRepository loanRepository;

    public BookServiceImpl(BookRepository bookRepository, LoanRepository loanRepository) {
        this.bookRepository = bookRepository;
        this.loanRepository = loanRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Book> getAllBooks(String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return bookRepository.findAll();
        }
        String value = keyword.trim();
        return bookRepository
                .findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCaseOrIsbnContainingIgnoreCaseOrCategoryContainingIgnoreCase(
                        value, value, value, value);
    }

    @Override
    @Transactional(readOnly = true)
    public Book getBookById(int id) {
        return bookRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found with id: " + id));
    }

    @Override
    public Book createBook(Book input) {
        Book book = new Book();
        apply(book, input);
        int total = input.getTotalCopies() == null ? 0 : input.getTotalCopies();
        book.setTotalCopies(total);
        book.setAvailableCopies(total);
        checkIsbn(0, book.getIsbn());
        return bookRepository.save(book);
    }

    @Override
    public Book updateBook(int id, Book input) {
        Book book = getBookById(id);
        int borrowed = book.getTotalCopies() - book.getAvailableCopies();
        int total = input.getTotalCopies() == null ? book.getTotalCopies() : input.getTotalCopies();
        if (total < borrowed) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Total copies (" + total + ") cannot be less than borrowed copies (" + borrowed + ")");
        }
        // Check the unique ISBN before changing the managed entity so the
        // duplicate check is not skipped by an early Hibernate flush.
        checkIsbn(id, trimToNull(input.getIsbn()));
        apply(book, input);
        book.setTotalCopies(total);
        book.setAvailableCopies(total - borrowed);
        return bookRepository.save(book);
    }

    @Override
    public void deleteBook(int id) {
        Book book = getBookById(id);
        if (loanRepository.countByBookIdAndReturnDateIsNull(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete book \"" + book.getTitle() + "\" because it has active loans");
        }
        loanRepository.deleteAll(loanRepository.findByBookId(id));
        bookRepository.delete(book);
    }

    private void apply(Book target, Book input) {
        target.setTitle(input.getTitle() == null ? null : input.getTitle().trim());
        target.setAuthor(trimToNull(input.getAuthor()));
        target.setIsbn(trimToNull(input.getIsbn()));
        target.setCategory(trimToNull(input.getCategory()));
    }

    private void checkIsbn(int currentId, String isbn) {
        if (isbn == null) {
            return;
        }
        bookRepository.findByIsbnIgnoreCase(isbn).ifPresent(existing -> {
            if (existing.getId() != currentId) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "ISBN already exists: " + isbn);
            }
        });
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
