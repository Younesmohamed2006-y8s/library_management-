package com.library.management.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.library.management.model.Loan;

public interface LoanRepository extends JpaRepository<Loan, Integer> {

    List<Loan> findAllByOrderByIdDesc();

    List<Loan> findByBookId(int bookId);

    List<Loan> findByMemberId(int memberId);

    List<Loan> findByBookIdAndReturnDateIsNull(int bookId);

    long countByBookIdAndReturnDateIsNull(int bookId);

    long countByMemberIdAndReturnDateIsNull(int memberId);
}
