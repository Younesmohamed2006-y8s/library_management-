/**
 * books.js
 * Books management page: server-side search/filter/pagination,
 * create, update, delete and book details.
 *
 * Note: availableCopies is read-only here – the backend owns it.
 */
(function () {
    "use strict";

    const {
        el, toast, openModal, closeModal, initModal, confirmDialog,
        formatNumber, withBusy, renderSkeletonRows,
        showEmptyState, hideEmptyState, renderPagination,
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
        category: "",
        loading: false
    };

    /** All categories discovered from the catalogue (for the filter). */
    let categories = [];

    /* ======================================================
       DOM references
       ====================================================== */
    const dom = {
        searchInput: document.getElementById("searchInput"),
        categoryFilter: document.getElementById("categoryFilter"),
        clearFiltersBtn: document.getElementById("clearFiltersBtn"),
        addBookBtn: document.getElementById("addBookBtn"),
        count: document.getElementById("booksCount"),
        stats: document.getElementById("bookStats"),
        tableWrap: document.getElementById("booksTableWrap"),
        tbody: document.getElementById("booksTableBody"),
        emptyState: document.getElementById("booksEmptyState"),
        emptyTitle: document.getElementById("emptyStateTitle"),
        emptyText: document.getElementById("emptyStateText"),
        emptyAction: document.getElementById("emptyStateAction"),
        pagination: document.getElementById("booksPagination"),
        prevBtn: document.getElementById("booksPrevBtn"),
        nextBtn: document.getElementById("booksNextBtn"),
        pageInfo: document.getElementById("booksPageInfo"),
        modal: document.getElementById("bookModal"),
        form: document.getElementById("bookForm"),
        submitBtn: document.getElementById("bookSubmitBtn"),
        detailsModal: document.getElementById("bookDetailsModal"),
        detailsTitle: document.getElementById("bookDetailsTitle"),
        detailsBody: document.getElementById("bookDetailsBody"),
        categoryList: document.getElementById("categoryList")
    };

    const fields = {
        id: document.getElementById("bookId"),
        title: document.getElementById("bookTitle"),
        author: document.getElementById("bookAuthor"),
        isbn: document.getElementById("bookIsbn"),
        category: document.getElementById("bookCategory"),
        publisher: document.getElementById("bookPublisher"),
        year: document.getElementById("bookYear"),
        copies: document.getElementById("bookCopies"),
        cover: document.getElementById("bookCover"),
        description: document.getElementById("bookDescription")
    };

    /* ======================================================
       Catalogue summary (totals + category list)
       ====================================================== */
    function renderStatsSkeleton() {
        if (!dom.stats) return;
        dom.stats.textContent = "";
        [
            ["Total books", "blue"],
            ["Total copies", "slate"],
            ["Available copies", "green"]
        ].forEach(([label, tone]) => {
            const card = el("article", "stat-card");
            const icon = el("span", `stat-icon stat-icon--${tone}`);
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
            const body = el("div", "stat-body");
            body.append(el("p", "stat-label", label), el("p", "stat-value stat-value--loading", "···"));
            card.append(icon, body);
            dom.stats.appendChild(card);
        });
    }

    function renderStats(books) {
        if (!dom.stats) return;
        const totals = books.reduce(
            (acc, book) => {
                acc.total += 1;
                acc.copies += Number(book.totalCopies) || 0;
                acc.available += Number(book.availableCopies) || 0;
                return acc;
            },
            { total: 0, copies: 0, available: 0 }
        );

        dom.stats.textContent = "";
        [
            ["Total books", totals.total, "blue"],
            ["Total copies", totals.copies, "slate"],
            ["Available copies", totals.available, "green"]
        ].forEach(([label, value, tone]) => {
            const card = el("article", "stat-card");
            const icon = el("span", `stat-icon stat-icon--${tone}`);
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
            const body = el("div", "stat-body");
            body.append(el("p", "stat-label", label), el("p", "stat-value", formatNumber(value)));
            card.append(icon, body);
            dom.stats.appendChild(card);
        });
    }

    /** Rebuild the category <select> and the datalist in the form. */
    function renderCategoryOptions() {
        if (!dom.categoryFilter) return;
        const current = dom.categoryFilter.value;

        dom.categoryFilter.textContent = "";
        const allOption = document.createElement("option");
        allOption.value = "";
        allOption.textContent = "All categories";
        dom.categoryFilter.appendChild(allOption);

        categories.forEach((name) => {
            const option = document.createElement("option");
            option.value = name;
            option.textContent = name;
            dom.categoryFilter.appendChild(option);
        });

        dom.categoryFilter.value = categories.includes(current) ? current : "";

        if (dom.categoryList) {
            dom.categoryList.textContent = "";
            categories.forEach((name) => {
                const option = document.createElement("option");
                option.value = name;
                dom.categoryList.appendChild(option);
            });
        }
    }

    /**
     * Load the full catalogue (single large page) to compute the
     * summary cards and the category filter list.
     */
    async function loadCatalogueMeta() {
        renderStatsSkeleton();
        try {
            const data = await window.API.get(
                window.API.buildQuery("/books", { page: 0, size: 1000 })
            );
            const page = window.API.normalizePage(data);
            const books = page.content;

            categories = [...new Set(
                books
                    .map((book) => String(book.category || "").trim())
                    .filter(Boolean)
            )].sort((a, b) => a.localeCompare(b));

            renderStats(books);
            renderCategoryOptions();
        } catch (error) {
            if (dom.stats) {
                dom.stats.textContent = "";
                const card = el("article", "stat-card");
                card.style.gridColumn = "1 / -1";
                card.append(
                    el("p", "stat-label", "Catalogue summary unavailable"),
                    el("p", "cell-sub", error.message)
                );
                dom.stats.appendChild(card);
            }
            toast("error", error.message, "Could not load catalogue");
        }
    }

    /* ======================================================
       Table rendering
       ====================================================== */

    /** Availability indicator – visual only, value comes from backend. */
    function copiesCell(available, total) {
        const cell = document.createElement("td");
        cell.className = "num";

        const wrap = el("span", "copies");
        const dot = el("span", "copies-dot");
        const value = Number(available) || 0;

        dot.className = `copies-dot ${value === 0 ? "copies-dot--none" : value <= 2 ? "copies-dot--low" : "copies-dot--ok"}`;

        wrap.append(dot, document.createTextNode(formatNumber(value)));
        cell.appendChild(wrap);
        cell.title = `${value} of ${Number(total) || 0} copies available`;
        return cell;
    }

    function actionButton(iconSvg, label, onClick, danger = false) {
        const btn = el("button", `icon-btn ${danger ? "icon-btn--danger" : ""}`);
        btn.type = "button";
        btn.setAttribute("aria-label", label);
        btn.title = label;
        btn.innerHTML = iconSvg;
        btn.addEventListener("click", onClick);
        return btn;
    }

    const ICON = {
        eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
        pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>',
        trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'
    };

    function renderTable(books) {
        dom.tbody.textContent = "";

        books.forEach((book) => {
            const tr = document.createElement("tr");

            // Book (cover + title + publisher)
            const bookCell = document.createElement("td");
            const primary = el("div", "cell-primary");

            const avatar = el("span", "cell-avatar");
            if (book.coverUrl) {
                const img = document.createElement("img");
                img.src = book.coverUrl;
                img.alt = "";
                img.loading = "lazy";
                img.addEventListener("error", () => {
                    avatar.textContent = String(book.title || "?").charAt(0).toUpperCase();
                });
                avatar.appendChild(img);
            } else {
                avatar.textContent = String(book.title || "?").charAt(0).toUpperCase();
            }

            const text = el("div", "cell-text");
            const titleBtn = el("button", "cell-link", book.title || "Untitled");
            titleBtn.type = "button";
            titleBtn.addEventListener("click", () => openDetails(book));

            const subParts = [book.publisher, book.publicationYear].filter(Boolean);
            text.append(titleBtn, el("span", "cell-sub", subParts.join(" · ")));
            primary.append(avatar, text);
            bookCell.appendChild(primary);

            // Author
            const authorCell = document.createElement("td");
            authorCell.textContent = book.author || "—";

            // Category
            const categoryCell = document.createElement("td");
            if (book.category) {
                categoryCell.appendChild(el("span", "badge badge--neutral", book.category));
            } else {
                categoryCell.textContent = "—";
            }

            // ISBN
            const isbnCell = document.createElement("td");
            isbnCell.className = "mono";
            isbnCell.textContent = book.isbn || "—";

            const availableCell = copiesCell(book.availableCopies, book.totalCopies);

            const totalCell = document.createElement("td");
            totalCell.className = "num";
            totalCell.textContent = formatNumber(book.totalCopies);

            // Actions
            const actionsCell = document.createElement("td");
            actionsCell.className = "actions-cell";
            actionsCell.append(
                actionButton(ICON.eye, `View ${book.title || "book"}`, () => openDetails(book)),
                actionButton(ICON.pencil, `Edit ${book.title || "book"}`, () => openEdit(book)),
                actionButton(ICON.trash, `Delete ${book.title || "book"}`, () => removeBook(book), true)
            );

            tr.append(
                bookCell, authorCell, categoryCell, isbnCell,
                availableCell, totalCell, actionsCell
            );
            dom.tbody.appendChild(tr);
        });
    }

    /* ======================================================
       Data loading
       ====================================================== */
    async function loadBooks() {
        if (state.loading) return;
        state.loading = true;

        hideEmptyState(dom.emptyState);
        dom.tableWrap.hidden = false;
        dom.count.textContent = "Loading…";
        renderSkeletonRows(dom.tbody, 7);

        try {
            const query = window.API.buildQuery("/books", {
                page: state.page,
                size: state.size,
                search: state.search,
                category: state.category
            });

            const data = await window.API.get(query);
            const page = window.API.normalizePage(data);

            // Guard against responses that arrive after the user changed page.
            if (page.page !== state.page && page.totalPages > 0) {
                state.page = Math.min(page.page, Math.max(0, page.totalPages - 1));
            }

            const hasFilters = Boolean(state.search || state.category);

            if (page.content.length === 0) {
                dom.tbody.textContent = "";
                dom.tableWrap.hidden = true;
                showEmptyState({
                    el: dom.emptyState,
                    title: dom.emptyTitle,
                    text: dom.emptyText,
                    action: dom.emptyAction,
                    heading: hasFilters ? "No matching books" : "No books yet",
                    message: hasFilters
                        ? "Try a different search term or clear the active filters."
                        : "Get started by adding your first book to the catalogue.",
                    actionLabel: hasFilters ? "Clear filters" : "Add book",
                    onAction: hasFilters ? clearFilters : openAdd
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
                : `Showing ${from}–${to} of ${formatNumber(total)} books`;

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
            dom.count.textContent = "Could not load books";
            dom.tableWrap.hidden = true;
            showEmptyState({
                el: dom.emptyState,
                title: dom.emptyTitle,
                text: dom.emptyText,
                action: dom.emptyAction,
                heading: "Unable to reach the backend",
                message: error.message,
                actionLabel: "Try again",
                onAction: loadBooks
            });
            toast("error", error.message, "Failed to load books");
        } finally {
            state.loading = false;
        }
    }

    function goToPage(page) {
        state.page = page;
        loadBooks();
    }

    /** Reload everything after a successful create/update/delete. */
    function refreshAll() {
        loadBooks();
        loadCatalogueMeta();
    }

    /* ======================================================
       Add / edit
       ====================================================== */
    function openAdd() {
        clearFormErrors(dom.form);
        dom.form.reset();
        fields.id.value = "";
        document.getElementById("bookModalTitle").textContent = "Add book";
        dom.submitBtn.textContent = "Save book";
        openModal(dom.modal);
    }

    function openEdit(book) {
        clearFormErrors(dom.form);
        fields.id.value = book.id ?? "";
        fields.title.value = book.title ?? "";
        fields.author.value = book.author ?? "";
        fields.isbn.value = book.isbn ?? "";
        fields.category.value = book.category ?? "";
        fields.publisher.value = book.publisher ?? "";
        fields.year.value = book.publicationYear ?? "";
        fields.copies.value = book.totalCopies ?? "";
        fields.cover.value = book.coverUrl ?? "";
        fields.description.value = book.description ?? "";

        document.getElementById("bookModalTitle").textContent = "Edit book";
        dom.submitBtn.textContent = "Save changes";
        openModal(dom.modal);
    }

    function readForm() {
        return {
            title: fields.title.value.trim(),
            author: fields.author.value.trim(),
            isbn: fields.isbn.value.trim(),
            category: fields.category.value.trim(),
            publisher: fields.publisher.value.trim(),
            publicationYear: fields.year.value ? Number(fields.year.value) : null,
            totalCopies: Number(fields.copies.value),
            coverUrl: fields.cover.value.trim(),
            description: fields.description.value.trim()
        };
    }

    async function submitForm(event) {
        event.preventDefault();
        clearFormErrors(dom.form);

        if (!validateRequired(dom.form)) {
            showFormError(dom.form, "Please fill in all required fields.");
            return;
        }

        const payload = readForm();

        if (!Number.isFinite(payload.totalCopies) || payload.totalCopies < 1) {
            fields.copies.classList.add("input--invalid");
            dom.form.querySelector('[data-error-for="bookCopies"]').textContent =
                "Total copies must be at least 1.";
            return;
        }

        if (payload.publicationYear !== null &&
            (payload.publicationYear < 1000 || payload.publicationYear > 2100)) {
            fields.year.classList.add("input--invalid");
            dom.form.querySelector('[data-error-for="bookYear"]').textContent =
                "Enter a year between 1000 and 2100.";
            return;
        }

        const editingId = fields.id.value;

        try {
            await withBusy(dom.submitBtn, async () => {
                if (editingId) {
                    await window.API.put(`/books/${encodeURIComponent(editingId)}`, payload);
                } else {
                    await window.API.post("/books", payload);
                }
            }, "Saving…");

            toast("success", editingId ? "Book details updated." : "Book added to the catalogue.",
                editingId ? "Book updated" : "Book created");
            closeModal(dom.modal);
            refreshAll();
        } catch (error) {
            showFormError(dom.form, error.message);
            toast("error", error.message, "Could not save book");
        }
    }

    /* ======================================================
       Delete
       ====================================================== */
    async function removeBook(book) {
        const confirmed = await confirmDialog({
            title: "Delete this book?",
            message: `"${book.title}" will be permanently removed from the catalogue. This action cannot be undone.`,
            confirmText: "Delete book"
        });
        if (!confirmed) return;

        try {
            await window.API.delete(`/books/${encodeURIComponent(book.id)}`);
            toast("success", `"${book.title}" was deleted.`, "Book deleted");
            refreshAll();
        } catch (error) {
            toast("error", error.message, "Could not delete book");
        }
    }

    /* ======================================================
       Details
       ====================================================== */
    function detailItem(label, value) {
        const item = el("dl", "detail-item");
        item.append(el("dt", null, label), el("dd", null, value || "—"));
        return item;
    }

    function openDetails(book) {
        dom.detailsTitle.textContent = book.title || "Book details";
        dom.detailsBody.textContent = "";

        // Hero: cover + heading
        const hero = el("div", "detail-hero");

        if (book.coverUrl) {
            const img = document.createElement("img");
            img.className = "detail-cover";
            img.src = book.coverUrl;
            img.alt = `Cover of ${book.title || "book"}`;
            img.addEventListener("error", () => img.remove());
            hero.appendChild(img);
        } else {
            const placeholder = el("div", "detail-cover detail-cover--placeholder");
            placeholder.setAttribute("aria-hidden", "true");
            placeholder.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
            hero.appendChild(placeholder);
        }

        const heading = el("div");
        heading.append(
            el("h4", "detail-heading", book.title || "Untitled"),
            el("p", "detail-meta", book.author || "Unknown author")
        );

        const tags = el("div", "detail-tags");
        if (book.category) tags.appendChild(el("span", "badge badge--active", book.category));
        const availability = Number(book.availableCopies) || 0;
        tags.appendChild(el(
            "span",
            `badge ${availability > 0 ? "badge--returned" : "badge--overdue"}`,
            availability > 0 ? `${availability} available` : "All copies out"
        ));
        heading.appendChild(tags);
        hero.appendChild(heading);
        dom.detailsBody.appendChild(hero);

        // Key facts
        const list = el("div", "detail-list");
        list.append(
            detailItem("ISBN", book.isbn),
            detailItem("Publisher", book.publisher),
            detailItem("Publication year", book.publicationYear ? String(book.publicationYear) : ""),
            detailItem("Copies", `${formatNumber(book.availableCopies)} available / ${formatNumber(book.totalCopies)} total`)
        );
        dom.detailsBody.appendChild(list);

        // Description
        if (book.description) {
            const section = el("div", "detail-description");
            section.append(el("h4", null, "Description"), el("p", null, book.description));
            dom.detailsBody.appendChild(section);
        }

        openModal(dom.detailsModal);
    }

    /* ======================================================
       Filters
       ====================================================== */
    function clearFilters() {
        state.search = "";
        state.category = "";
        state.page = 0;
        if (dom.searchInput) dom.searchInput.value = "";
        if (dom.categoryFilter) dom.categoryFilter.value = "";
        loadBooks();
    }

    function bindEvents() {
        // Debounced search – avoids one request per keystroke.
        dom.searchInput?.addEventListener("input", debounce(() => {
            state.search = dom.searchInput.value.trim();
            state.page = 0;
            loadBooks();
        }, 400));

        dom.searchInput?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                state.search = dom.searchInput.value.trim();
                state.page = 0;
                loadBooks();
            }
        });

        dom.categoryFilter?.addEventListener("change", () => {
            state.category = dom.categoryFilter.value;
            state.page = 0;
            loadBooks();
        });

        dom.clearFiltersBtn?.addEventListener("click", clearFilters);
        dom.addBookBtn?.addEventListener("click", openAdd);
        dom.form?.addEventListener("submit", submitForm);
        bindAutoClearError(dom.form);
    }

    /* ======================================================
       Init
       ====================================================== */
    document.addEventListener("DOMContentLoaded", () => {
        initModal(dom.modal);
        initModal(dom.detailsModal);
        bindEvents();
        loadBooks();
        loadCatalogueMeta();
    });
})();
