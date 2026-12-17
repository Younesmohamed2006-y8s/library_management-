package com.library.management.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.library.management.entity.Book;
import com.library.management.repository.BookRepository;
import com.library.management.repository.LoanRepository;
import com.library.management.web.ApiException;

@Service
@Transactional
public class BookService {

    private final BookRepository books;
    private final LoanRepository loans;

    public BookService(BookRepository books, LoanRepository loans) {
        this.books = books;
        this.loans = loans;
    }

    @Transactional(readOnly = true)
    public List<Book> list(String q) {
        if (!StringUtils.hasText(q)) {
            return books.findAll();
        }
        return books.search(q.trim());
    }

    @Transactional(readOnly = true)
    public Book get(Long id) {
        return books.findById(id)
                .orElseThrow(() -> ApiException.notFound("لا يوجد كتاب بالمعرّف " + id));
    }

    public Book create(Book input) {
        Book book = new Book();
        apply(book, input);
        int total = input.getTotalCopies() == null ? 0 : input.getTotalCopies();
        book.setTotalCopies(total);
        book.setAvailableCopies(total);
        checkIsbn(null, book.getIsbn());
        return books.save(book);
    }

    public Book update(Long id, Book input) {
        Book book = get(id);
        int borrowed = book.getTotalCopies() - book.getAvailableCopies();
        apply(book, input);
        int total = input.getTotalCopies() == null ? book.getTotalCopies() : input.getTotalCopies();
        if (total < borrowed) {
            throw ApiException.badRequest("لا يمكن تقليل عدد النسخ إلى " + total
                    + " لأن " + borrowed + " نسخة معارة حالياً");
        }
        book.setTotalCopies(total);
        book.setAvailableCopies(total - borrowed);
        checkIsbn(id, book.getIsbn());
        return books.save(book);
    }

    public void delete(Long id) {
        Book book = get(id);
        if (loans.countByBookIdAndReturnDateIsNull(id) > 0) {
            throw ApiException.conflict("لا يمكن حذف كتاب معار حالياً: " + book.getTitle()
                    + " — استرجع النسخ الأول");
        }
        // نحذف سجل الإعارات المرتجعة مع الكتاب عشان ما يفضلش سجل معلق
        loans.deleteAll(loans.findByBookId(id));
        books.delete(book);
    }

    private void apply(Book target, Book input) {
        target.setTitle(input.getTitle() == null ? null : input.getTitle().trim());
        target.setAuthor(trimToNull(input.getAuthor()));
        target.setIsbn(trimToNull(input.getIsbn()));
        target.setCategory(trimToNull(input.getCategory()));
    }

    private void checkIsbn(Long currentId, String isbn) {
        if (isbn == null) {
            return;
        }
        books.findByIsbnIgnoreCase(isbn).ifPresent(existing -> {
            if (currentId == null || !existing.getId().equals(currentId)) {
                throw ApiException.conflict("رقم ISBN مستخدم في كتاب آخر: " + isbn);
            }
        });
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
