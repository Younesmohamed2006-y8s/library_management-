package com.library.management.service;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.library.management.dto.LoanRequest;
import com.library.management.entity.Book;
import com.library.management.entity.Loan;
import com.library.management.entity.Member;
import com.library.management.repository.BookRepository;
import com.library.management.repository.LoanRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.web.ApiException;

@Service
@Transactional
public class LoanService {

    private static final int DEFAULT_LOAN_DAYS = 14;

    private final LoanRepository loans;
    private final BookRepository books;
    private final MemberRepository members;

    public LoanService(LoanRepository loans, BookRepository books, MemberRepository members) {
        this.loans = loans;
        this.books = books;
        this.members = members;
    }

    @Transactional(readOnly = true)
    public List<Loan> list(String status, Long memberId) {
        List<Loan> all = memberId == null
                ? loans.findAllByOrderByIdDesc()
                : loans.findByMemberIdOrderByIdDesc(memberId);
        String filter = status == null ? "all" : status.trim().toLowerCase();
        LocalDate today = LocalDate.now();
        switch (filter) {
            case "active":
                return all.stream()
                        .filter(l -> l.getReturnDate() == null)
                        .collect(Collectors.toList());
            case "returned":
                return all.stream()
                        .filter(l -> l.getReturnDate() != null)
                        .collect(Collectors.toList());
            case "overdue":
                return all.stream()
                        .filter(l -> l.getReturnDate() == null && l.getDueDate().isBefore(today))
                        .collect(Collectors.toList());
            default:
                return all;
        }
    }

    @Transactional(readOnly = true)
    public Loan get(Long id) {
        return loans.findById(id)
                .orElseThrow(() -> ApiException.notFound("لا توجد عملية إعارة بالمعرّف " + id));
    }

    public Loan borrow(LoanRequest request) {
        if (request.getBookId() == null) {
            throw ApiException.badRequest("اختر الكتاب المطلوب إعارته");
        }
        if (request.getMemberId() == null) {
            throw ApiException.badRequest("اختر العضو الذي سيستعير الكتاب");
        }

        Book book = books.findById(request.getBookId())
                .orElseThrow(() -> ApiException.notFound("لا يوجد كتاب بالمعرّف " + request.getBookId()));
        Member member = members.findById(request.getMemberId())
                .orElseThrow(() -> ApiException.notFound("لا يوجد عضو بالمعرّف " + request.getMemberId()));

        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw ApiException.conflict("لا توجد نسخ متاحة من كتاب \"" + book.getTitle() + "\" حالياً");
        }

        LocalDate today = LocalDate.now();
        LocalDate due = request.getDueDate() == null ? today.plusDays(DEFAULT_LOAN_DAYS) : request.getDueDate();
        if (due.isBefore(today)) {
            throw ApiException.badRequest("تاريخ الاستحقاق لا يكون قبل تاريخ الإعارة");
        }

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        books.save(book);

        Loan loan = new Loan();
        loan.setBook(book);
        loan.setMember(member);
        loan.setLoanDate(today);
        loan.setDueDate(due);
        return loans.save(loan);
    }

    public Loan returnLoan(Long id) {
        Loan loan = get(id);
        if (loan.getReturnDate() != null) {
            throw ApiException.conflict("هذه الإعارة مرتجعة بالفعل بتاريخ " + loan.getReturnDate());
        }
        loan.setReturnDate(LocalDate.now());
        Book book = loan.getBook();
        int total = book.getTotalCopies() == null ? 0 : book.getTotalCopies();
        int available = book.getAvailableCopies() == null ? 0 : book.getAvailableCopies();
        book.setAvailableCopies(Math.min(total, available + 1));
        books.save(book);
        return loans.save(loan);
    }

    public void delete(Long id) {
        Loan loan = get(id);
        if (loan.getReturnDate() == null) {
            Book book = loan.getBook();
            int available = book.getAvailableCopies() == null ? 0 : book.getAvailableCopies();
            int total = book.getTotalCopies() == null ? 0 : book.getTotalCopies();
            book.setAvailableCopies(Math.min(total, available + 1));
            books.save(book);
        }
        loans.delete(loan);
    }
}
