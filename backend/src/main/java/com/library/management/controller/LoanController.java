package com.library.management.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.library.management.model.Loan;
import com.library.management.service.LoanService;

@RestController
@RequestMapping("/loan")
public class LoanController {

    private final LoanService loanService;

    public LoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @PostMapping("/create")
    public Loan createLoan(@RequestBody Loan loan) {
        return loanService.createLoan(loan);
    }

    @GetMapping("/get-all")
    public List<Loan> getAllLoans(@RequestParam(defaultValue = "all") String status) {
        return loanService.getAllLoans(status);
    }

    @GetMapping("/get-by-id/{id}")
    public Loan getLoanById(@PathVariable int id) {
        return loanService.getLoanById(id);
    }

    @PostMapping("/return/{id}")
    public Loan returnLoan(@PathVariable int id) {
        return loanService.returnLoan(id);
    }

    @DeleteMapping("/delete/{id}")
    public void deleteLoan(@PathVariable int id) {
        loanService.deleteLoan(id);
    }
}
