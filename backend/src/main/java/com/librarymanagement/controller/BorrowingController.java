package com.librarymanagement.controller;

import com.librarymanagement.dto.request.BorrowingRequest;
import com.librarymanagement.dto.response.BorrowingResponse;
import com.librarymanagement.dto.response.PageResponse;
import com.librarymanagement.service.BorrowingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Circulation endpoints: /api/v1/borrowings
 */
@RestController
@RequestMapping("/api/v1/borrowings")
public class BorrowingController {

    private final BorrowingService borrowingService;

    public BorrowingController(BorrowingService borrowingService) {
        this.borrowingService = borrowingService;
    }

    /**
     * GET /api/v1/borrowings?page=0&amp;size=10&amp;search=ahmed&amp;status=ACTIVE
     * <p>
     * Status accepts ALL, ACTIVE, OVERDUE or RETURNED (case-insensitive).
     */
    @GetMapping
    public PageResponse<BorrowingResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return borrowingService.getAll(search, status, page, size);
    }

    @GetMapping("/{id}")
    public BorrowingResponse getById(@PathVariable Long id) {
        return borrowingService.getById(id);
    }

    /**
     * POST /api/v1/borrowings - lend a book to a member.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BorrowingResponse create(@Valid @RequestBody BorrowingRequest request) {
        return borrowingService.create(request);
    }

    /**
     * POST /api/v1/borrowings/{id}/return - hand a borrowed book back.
     */
    @PostMapping("/{id}/return")
    public BorrowingResponse returnBook(@PathVariable Long id) {
        return borrowingService.returnBook(id);
    }
}
