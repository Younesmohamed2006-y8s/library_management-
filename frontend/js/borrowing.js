/**
 * borrowing.js
 * Borrowing management page: list, search, filter, borrow a book
 * for a member and process returns.
 */
(function () {
    "use strict";

    const {
        el, toast, openModal, closeModal, initModal, confirmDialog,
        formatDate, borrowingStatus, defaultDueDateISO, withBusy,
        renderSkeletonRows, showEmptyState, hideEmptyState, renderPagination,
        validateRequired, clearFormErrors, showFormError, bindAutoClearError,
        debounce
    } = window.UI;

    /* ======================================================
       State
       ====================================================== */
    const state = {
        page: 0,
        size: 10,
        search: "",
        status: "",
        loading: false
    };

    /** Cached option lists for the borrow form. */
    let borrowableBooks = [];
    let allMembers = [];

    /* ======================================================
       DOM references
       ====================================================== */
    const dom = {
        searchInput: document.getElementById("searchInput"),
        statusFilter: document.getElementById("statusFilter"),
        clearFiltersBtn: document.getElementById("clearFiltersBtn"),
        borrowBtn: document.getElementById("borrowBtn"),
        count: document.getElementById("borrowingsCount"),
        tableWrap: document.getElementById("borrowingsTableWrap"),
        tbody: document.getElementById("borrowingsTableBody"),
        emptyState: document.getElementById("borrowingsEmptyState"),
        emptyTitle: document.getElementById("emptyStateTitle"),
        emptyText: document.getElementById("emptyStateText"),
        emptyAction: document.getElementById("emptyStateAction"),
        pagination: document.getElementById("borrowingsPagination"),
        prevBtn: document.getElementById("borrowingsPrevBtn"),
        nextBtn: document.getElementById("borrowingsNextBtn"),
        pageInfo: document.getElementById("borrowingsPageInfo"),
        modal: document.getElementById("borrowModal"),
        form: document.getElementById("borrowForm"),
        submitBtn: document.getElementById("borrowSubmitBtn"),
        bookSelect: document.getElementById("borrowBook"),
        memberSelect: document.getElementById("borrowMember"),
        dueDate: document.getElementById("borrowDueDate")
    };

    /* ======================================================
       Table rendering
       ====================================================== */
    const ICON = {
        undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"></polyline><path d="M20 20v-7a4 4 0 0 0-4-4H4"></path></svg>'
    };

    function statusBadge(status) {
        const map = {
            ACTIVE: ["badge--active", "Active"],
            OVERDUE: ["badge--overdue", "Overdue"],
            RETURNED: ["badge--returned", "Returned"]
        };
        const [className, label] = map[status] || ["badge--neutral", status || "Unknown"];
        return el("span", `badge ${className}`, label);
    }

    function dateCell(value, highlightOverdue, isOverdue) {
        const cell = document.createElement("td");
        cell.className = "cell-muted";
        if (isOverdue && highlightOverdue) {
            cell.style.color = "var(--danger)";
            cell.style.fontWeight = "600";
        }
        cell.textContent = formatDate(value);
        return cell;
    }

    function renderTable(records) {
        dom.tbody.textContent = "";

        records.forEach((record) => {
            const status = borrowingStatus(record);
            const isOverdue = status === "OVERDUE";

            const tr = document.createElement("tr");
            if (isOverdue) tr.className = "row--overdue";

            // Book
            const bookCell = document.createElement("td");
            const bookText = el("div", "cell-text");
            bookText.append(
                el("span", "cell-title", record.bookTitle || record.book?.title || "—"),
                el("span", "cell-sub", record.bookAuthor || record.book?.author || "")
            );
            bookCell.appendChild(bookText);

            // Member
            const memberCell = document.createElement("td");
            const memberText = el("div", "cell-text");
            memberText.append(
                el("span", "cell-title", record.memberName || record.member?.fullName || "—"),
                el("span", "cell-sub", record.memberEmail || record.member?.email || "")
            );
            memberCell.appendChild(memberText);

            // Status
            const statusCell = document.createElement("td");
            statusCell.appendChild(statusBadge(status));

            // Dates
            const borrowedCell = dateCell(record.borrowDate, false, false);
            const dueCell = dateCell(record.dueDate, true, isOverdue);
            const returnedCell = dateCell(record.returnDate, false, false);

            // Actions
            const actionsCell = document.createElement("td");
            actionsCell.className = "actions-cell";

            if (status !== "RETURNED") {
                const returnBtn = el("button", "btn btn-outline");
                returnBtn.type = "button";
                returnBtn.textContent = "Return";
                returnBtn.setAttribute("aria-label",
                    `Return ${record.bookTitle || record.book?.title || "book"}`);
                returnBtn.addEventListener("click", () => returnBook(record));
                actionsCell.appendChild(returnBtn);
            } else {
                const done = el("span", "cell-muted", "Completed");
                actionsCell.appendChild(done);
            }

            tr.append(
                bookCell, memberCell, statusCell,
                borrowedCell, dueCell, returnedCell, actionsCell
            );
            dom.tbody.appendChild(tr);
        });
    }

    /* ======================================================
       Data loading
       ====================================================== */
    async function loadBorrowings() {
        if (state.loading) return;
        state.loading = true;

        hideEmptyState(dom.emptyState);
        dom.tableWrap.hidden = false;
        dom.count.textContent = "Loading…";
        renderSkeletonRows(dom.tbody, 7);

        try {
            const query = window.API.buildQuery("/borrowings", {
                page: state.page,
                size: state.size,
                search: state.search,
                status: state.status
            });

            const data = await window.API.get(query);
            const page = window.API.normalizePage(data);

            if (page.page !== state.page && page.totalPages > 0) {
                state.page = Math.min(page.page, Math.max(0, page.totalPages - 1));
            }

            const hasFilters = Boolean(state.search || state.status);

            if (page.content.length === 0) {
                dom.tbody.textContent = "";
                dom.tableWrap.hidden = true;
                showEmptyState({
                    el: dom.emptyState,
                    title: dom.emptyTitle,
                    text: dom.emptyText,
                    action: dom.emptyAction,
                    heading: hasFilters ? "No matching borrowings" : "No borrowings yet",
                    message: hasFilters
                        ? "Try a different search term or clear the active filters."
                        : "Lend your first book to a member to see records here.",
                    actionLabel: hasFilters ? "Clear filters" : "Borrow a book",
                    onAction: hasFilters ? clearFilters : openBorrow
                });
            } else {
                renderTable(page.content);
                hideEmptyState(dom.emptyState);
                dom.tableWrap.hidden = false;
            }

            const total = page.totalElements;
            const from = total === 0 ? 0 : page.page * page.size + 1;
            const to = Math.min(total, page.page * page.size + page.content.length);
            dom.count.textContent = total === 0
                ? "No records"
                : `Showing ${from}–${to} of ${formatNumberSafe(total)} borrowings`;

            renderPagination({
                nav: dom.pagination,
                prevBtn: dom.prevBtn,
                nextBtn: dom.nextBtn,
                info: dom.pageInfo,
                page: page.page,
                totalPages: page.totalPages,
                totalElements: page.totalElements,
                onChange: goToPage
            });
        } catch (error) {
            dom.tbody.textContent = "";
            dom.count.textContent = "Could not load borrowings";
            dom.tableWrap.hidden = true;
            showEmptyState({
                el: dom.emptyState,
                title: dom.emptyTitle,
                text: dom.emptyText,
                action: dom.emptyAction,
                heading: "Unable to reach the backend",
                message: error.message,
                actionLabel: "Try again",
                onAction: loadBorrowings
            });
            toast("error", error.message, "Failed to load borrowings");
        } finally {
            state.loading = false;
        }
    }

    function formatNumberSafe(value) {
        return Number(value).toLocaleString();
    }

    function goToPage(page) {
        state.page = page;
        loadBorrowings();
    }

    /* ======================================================
       Borrow form options
       ====================================================== */

    /** Populate the book select – only books with available copies. */
    function renderBookOptions(books) {
        borrowableBooks = books.filter((book) => Number(book.availableCopies) > 0);
        dom.bookSelect.textContent = "";

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = borrowableBooks.length
            ? "Select a book…"
            : "No books with available copies";
        dom.bookSelect.appendChild(placeholder);

        borrowableBooks.forEach((book) => {
            const option = document.createElement("option");
            option.value = String(book.id);
            option.textContent = `${book.title} — ${book.availableCopies} available`;
            dom.bookSelect.appendChild(option);
        });

        dom.submitBtn.disabled = borrowableBooks.length === 0;
    }

    /** Populate the member select with every registered member. */
    function renderMemberOptions(members) {
        allMembers = members;
        dom.memberSelect.textContent = "";

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = members.length ? "Select a member…" : "No members registered";
        dom.memberSelect.appendChild(placeholder);

        members.forEach((member) => {
            const option = document.createElement("option");
            option.value = String(member.id);
            option.textContent = member.email
                ? `${member.fullName} (${member.email})`
                : member.fullName;
            dom.memberSelect.appendChild(option);
        });
    }

    /**
     * Refresh the borrow form option lists (called on init and after
     * every borrow/return so availability stays accurate).
     */
    async function loadBorrowOptions() {
        const [booksResult, membersResult] = await Promise.allSettled([
            window.API.get(window.API.buildQuery("/books", { page: 0, size: 1000 })),
            window.API.get(window.API.buildQuery("/members", { page: 0, size: 1000 }))
        ]);

        if (booksResult.status === "fulfilled") {
            renderBookOptions(window.API.normalizePage(booksResult.value).content);
        } else {
            dom.bookSelect.textContent = "";
            const option = document.createElement("option");
            option.value = "";
            option.textContent = "Could not load books";
            dom.bookSelect.appendChild(option);
            dom.submitBtn.disabled = true;
        }

        if (membersResult.status === "fulfilled") {
            renderMemberOptions(window.API.normalizePage(membersResult.value).content);
        } else {
            dom.memberSelect.textContent = "";
            const option = document.createElement("option");
            option.value = "";
            option.textContent = "Could not load members";
            dom.memberSelect.appendChild(option);
        }
    }

    /* ======================================================
       Borrow a book
       ====================================================== */
    function openBorrow() {
        clearFormErrors(dom.form);
        dom.form.reset();
        dom.dueDate.value = defaultDueDateISO();
        openModal(dom.modal);
        // Options are refreshed when the modal opens so availability is current.
        loadBorrowOptions();
    }

    async function submitBorrow(event) {
        event.preventDefault();
        clearFormErrors(dom.form);

        if (!validateRequired(dom.form)) {
            showFormError(dom.form, "Please select a book, a member and a due date.");
            return;
        }

        const payload = {
            bookId: Number(dom.bookSelect.value),
            memberId: Number(dom.memberSelect.value),
            dueDate: dom.dueDate.value
        };

        try {
            await withBusy(dom.submitBtn, async () => {
                await window.API.post("/borrowings", payload);
            }, "Processing…");

            const bookLabel = dom.bookSelect.selectedOptions[0]?.textContent || "Book";
            toast("success", `${bookLabel} has been borrowed.`, "Borrowing created");
            closeModal(dom.modal);
            loadBorrowings();
            loadBorrowOptions();
        } catch (error) {
            showFormError(dom.form, error.message);
            toast("error", error.message, "Could not create borrowing");
            // Availability may have changed – refresh the options.
            loadBorrowOptions();
        }
    }

    /* ======================================================
       Return a book
       ====================================================== */
    async function returnBook(record) {
        const title = record.bookTitle || record.book?.title || "this book";
        const member = record.memberName || record.member?.fullName || "the member";

        const confirmed = await confirmDialog({
            title: "Confirm book return?",
            message: `Mark "${title}" borrowed by ${member} as returned? The copy will become available again.`,
            confirmText: "Confirm return",
            danger: false
        });
        if (!confirmed) return;

        try {
            await window.API.post(`/borrowings/${encodeURIComponent(record.id)}/return`);
            toast("success", `"${title}" was returned successfully.`, "Book returned");
            loadBorrowings();
            loadBorrowOptions();
        } catch (error) {
            toast("error", error.message, "Could not process return");
        }
    }

    /* ======================================================
       Filters
       ====================================================== */
    function clearFilters() {
        state.search = "";
        state.status = "";
        state.page = 0;
        if (dom.searchInput) dom.searchInput.value = "";
        if (dom.statusFilter) dom.statusFilter.value = "";
        loadBorrowings();
    }

    function bindEvents() {
        dom.searchInput?.addEventListener("input", debounce(() => {
            state.search = dom.searchInput.value.trim();
            state.page = 0;
            loadBorrowings();
        }, 400));

        dom.searchInput?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                state.search = dom.searchInput.value.trim();
                state.page = 0;
                loadBorrowings();
            }
        });

        dom.statusFilter?.addEventListener("change", () => {
            state.status = dom.statusFilter.value;
            state.page = 0;
            loadBorrowings();
        });

        dom.clearFiltersBtn?.addEventListener("click", clearFilters);
        dom.borrowBtn?.addEventListener("click", openBorrow);
        dom.form?.addEventListener("submit", submitBorrow);
        bindAutoClearError(dom.form);
    }

    /* ======================================================
       Init
       ====================================================== */
    document.addEventListener("DOMContentLoaded", () => {
        initModal(dom.modal);
        dom.dueDate.value = defaultDueDateISO();
        bindEvents();
        loadBorrowings();
        loadBorrowOptions();
    });
})();
