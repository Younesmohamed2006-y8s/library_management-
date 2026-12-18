package com.library.management.service;

import java.util.List;

import com.library.management.model.Loan;

public interface LoanService {

    List<Loan> getAllLoans(String status);

    Loan getLoanById(int id);

    Loan createLoan(Loan loan);

    Loan returnLoan(int id);

    void deleteLoan(int id);
}
