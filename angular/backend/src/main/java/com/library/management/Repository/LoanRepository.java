package com.library.management.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.library.management.model.Loan;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    List<Loan> findAllByOrderByIdDesc();

    List<Loan> findByMemberId(Long memberId);

    List<Loan> findByMemberIdOrderByIdDesc(Long memberId);

    List<Loan> findByBookId(Long bookId);

    List<Loan> findByBookIdAndReturnDateIsNull(Long bookId);

    long countByBookIdAndReturnDateIsNull(Long bookId);

    long countByMemberIdAndReturnDateIsNull(Long memberId);

    long countByBookId(Long bookId);

    long countByMemberId(Long memberId);

    long countByReturnDateIsNull();
}
