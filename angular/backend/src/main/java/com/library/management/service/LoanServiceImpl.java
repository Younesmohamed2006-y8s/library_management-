package com.library.management.service;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.library.management.Repository.BookRepository;
import com.library.management.Repository.LoanRepository;
import com.library.management.Repository.MemberRepository;
import com.library.management.model.Book;
import com.library.management.model.Loan;
import com.library.management.model.Member;

@Service
@Transactional
public class LoanServiceImpl implements LoanService {

    private static final int DEFAULT_LOAN_DAYS = 14;

    private final LoanRepository loanRepository;
    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;

    public LoanServiceImpl(LoanRepository loanRepository,
                           BookRepository bookRepository,
                           MemberRepository memberRepository) {
        this.loanRepository = loanRepository;
        this.bookRepository = bookRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Loan> getAllLoans(String status) {
        List<Loan> loans = loanRepository.findAllByOrderByIdDesc();
        String filter = status == null ? "all" : status.trim().toLowerCase();
        LocalDate today = LocalDate.now();
        switch (filter) {
            case "active":
                return loans.stream()
                        .filter(loan -> loan.getReturnDate() == null)
                        .collect(Collectors.toList());
            case "returned":
                return loans.stream()
                        .filter(loan -> loan.getReturnDate() != null)
                        .collect(Collectors.toList());
            case "overdue":
                return loans.stream()
                        .filter(loan -> loan.getReturnDate() == null && loan.getDueDate().isBefore(today))
                        .collect(Collectors.toList());
            default:
                return loans;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Loan getLoanById(int id) {
        return loanRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found with id: " + id));
    }

    @Override
    public Loan createLoan(Loan request) {
        if (request.getBookId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Book id is required");
        }
        if (request.getMemberId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Member id is required");
        }

        Book book = bookRepository.findById(request.getBookId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Book not found with id: " + request.getBookId()));
        Member member = memberRepository.findById(request.getMemberId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Member not found with id: " + request.getMemberId()));

        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No available copies for book \"" + book.getTitle() + "\"");
        }

        LocalDate today = LocalDate.now();
        LocalDate dueDate = request.getDueDate() == null ? today.plusDays(DEFAULT_LOAN_DAYS) : request.getDueDate();
        if (dueDate.isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date cannot be before today");
        }

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);

        Loan loan = new Loan();
        loan.setBookId(book.getId());
        loan.setMemberId(member.getId());
        loan.setLoanDate(today);
        loan.setDueDate(dueDate);
        return loanRepository.save(loan);
    }

    @Override
    public Loan returnLoan(int id) {
        Loan loan = getLoanById(id);
        if (loan.getReturnDate() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This loan is already returned on " + loan.getReturnDate());
        }

        loan.setReturnDate(LocalDate.now());

        Book book = bookRepository.findById(loan.getBookId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Book not found with id: " + loan.getBookId()));
        int total = book.getTotalCopies() == null ? 0 : book.getTotalCopies();
        int available = book.getAvailableCopies() == null ? 0 : book.getAvailableCopies();
        book.setAvailableCopies(Math.min(total, available + 1));
        bookRepository.save(book);

        return loanRepository.save(loan);
    }

    @Override
    public void deleteLoan(int id) {
        Loan loan = getLoanById(id);
        if (loan.getReturnDate() == null) {
            Book book = bookRepository.findById(loan.getBookId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Book not found with id: " + loan.getBookId()));
            int total = book.getTotalCopies() == null ? 0 : book.getTotalCopies();
            int available = book.getAvailableCopies() == null ? 0 : book.getAvailableCopies();
            book.setAvailableCopies(Math.min(total, available + 1));
            bookRepository.save(book);
        }
        loanRepository.delete(loan);
    }
}
