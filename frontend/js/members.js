/**
 * members.js
 * Members management page: server-side search/pagination,
 * create, update and delete members.
 */
(function () {
    "use strict";

    const {
        el, toast, openModal, closeModal, initModal, confirmDialog,
        formatDate, withBusy, renderSkeletonRows,
        showEmptyState, hideEmptyState, renderPagination,
        validateRequired, validateEmail, clearFormErrors, showFormError,
        bindAutoClearError, debounce
    } = window.UI;

    /* ======================================================
       State
       ====================================================== */
    const state = {
        page: 0,
        size: 10,
        search: "",
        loading: false
    };

    /* ======================================================
       DOM references
       ====================================================== */
    const dom = {
        searchInput: document.getElementById("searchInput"),
        clearFiltersBtn: document.getElementById("clearFiltersBtn"),
        addMemberBtn: document.getElementById("addMemberBtn"),
        count: document.getElementById("membersCount"),
        tableWrap: document.getElementById("membersTableWrap"),
        tbody: document.getElementById("membersTableBody"),
        emptyState: document.getElementById("membersEmptyState"),
        emptyTitle: document.getElementById("emptyStateTitle"),
        emptyText: document.getElementById("emptyStateText"),
        emptyAction: document.getElementById("emptyStateAction"),
        pagination: document.getElementById("membersPagination"),
        prevBtn: document.getElementById("membersPrevBtn"),
        nextBtn: document.getElementById("membersNextBtn"),
        pageInfo: document.getElementById("membersPageInfo"),
        modal: document.getElementById("memberModal"),
        form: document.getElementById("memberForm"),
        submitBtn: document.getElementById("memberSubmitBtn")
    };

    const fields = {
        id: document.getElementById("memberId"),
        name: document.getElementById("memberName"),
        email: document.getElementById("memberEmail"),
        phone: document.getElementById("memberPhone"),
        address: document.getElementById("memberAddress")
    };

    /* ======================================================
       Table rendering
       ====================================================== */
    const ICON = {
        pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>',
        trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'
    };

    function actionButton(iconSvg, label, onClick, danger = false) {
        const btn = el("button", `icon-btn ${danger ? "icon-btn--danger" : ""}`);
        btn.type = "button";
        btn.setAttribute("aria-label", label);
        btn.title = label;
        btn.innerHTML = iconSvg;
        btn.addEventListener("click", onClick);
        return btn;
    }

    function renderTable(members) {
        dom.tbody.textContent = "";

        members.forEach((member) => {
            const tr = document.createElement("tr");

            // Member (avatar initial + name + address)
            const memberCell = document.createElement("td");
            const primary = el("div", "cell-primary");

            const avatar = el("span", "cell-avatar");
            avatar.textContent = String(member.fullName || "?").trim().charAt(0).toUpperCase() || "?";

            const text = el("div", "cell-text");
            text.append(
                el("span", "cell-title", member.fullName || "Unnamed member"),
                el("span", "cell-sub", member.address || "No address on file")
            );

            primary.append(avatar, text);
            memberCell.appendChild(primary);

            // Email
            const emailCell = document.createElement("td");
            if (member.email) {
                const link = document.createElement("a");
                link.href = `mailto:${member.email}`;
                link.className = "cell-link";
                link.textContent = member.email;
                emailCell.appendChild(link);
            } else {
                emailCell.textContent = "—";
                emailCell.className = "cell-muted";
            }

            // Phone
            const phoneCell = document.createElement("td");
            phoneCell.className = member.phone ? "mono" : "cell-muted";
            phoneCell.textContent = member.phone || "—";

            // Registration date
            const dateCell = document.createElement("td");
            dateCell.className = "cell-muted";
            dateCell.textContent = formatDate(member.createdAt || member.registrationDate);

            // Actions
            const actionsCell = document.createElement("td");
            actionsCell.className = "actions-cell";
            actionsCell.append(
                actionButton(ICON.pencil, `Edit ${member.fullName || "member"}`, () => openEdit(member)),
                actionButton(ICON.trash, `Delete ${member.fullName || "member"}`, () => removeMember(member), true)
            );

            tr.append(memberCell, emailCell, phoneCell, dateCell, actionsCell);
            dom.tbody.appendChild(tr);
        });
    }

    /* ======================================================
       Data loading
       ====================================================== */
    async function loadMembers() {
        if (state.loading) return;
        state.loading = true;

        hideEmptyState(dom.emptyState);
        dom.tableWrap.hidden = false;
        dom.count.textContent = "Loading…";
        renderSkeletonRows(dom.tbody, 5);

        try {
            const query = window.API.buildQuery("/members", {
                page: state.page,
                size: state.size,
                search: state.search
            });

            const data = await window.API.get(query);
            const page = window.API.normalizePage(data);

            if (page.page !== state.page && page.totalPages > 0) {
                state.page = Math.min(page.page, Math.max(0, page.totalPages - 1));
            }

            const hasSearch = Boolean(state.search);

            if (page.content.length === 0) {
                dom.tbody.textContent = "";
                dom.tableWrap.hidden = true;
                showEmptyState({
                    el: dom.emptyState,
                    title: dom.emptyTitle,
                    text: dom.emptyText,
                    action: dom.emptyAction,
                    heading: hasSearch ? "No matching members" : "No members yet",
                    message: hasSearch
                        ? "Try a different name, email or phone number."
                        : "Register your first member to start lending books.",
                    actionLabel: hasSearch ? "Clear search" : "Add member",
                    onAction: hasSearch ? clearFilters : openAdd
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
                : `Showing ${from}–${to} of ${formatNumberSafe(total)} members`;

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
            dom.count.textContent = "Could not load members";
            dom.tableWrap.hidden = true;
            showEmptyState({
                el: dom.emptyState,
                title: dom.emptyTitle,
                text: dom.emptyText,
                action: dom.emptyAction,
                heading: "Unable to reach the backend",
                message: error.message,
                actionLabel: "Try again",
                onAction: loadMembers
            });
            toast("error", error.message, "Failed to load members");
        } finally {
            state.loading = false;
        }
    }

    function formatNumberSafe(value) {
        return Number(value).toLocaleString();
    }

    function goToPage(page) {
        state.page = page;
        loadMembers();
    }

    /* ======================================================
       Add / edit
       ====================================================== */
    function openAdd() {
        clearFormErrors(dom.form);
        dom.form.reset();
        fields.id.value = "";
        document.getElementById("memberModalTitle").textContent = "Add member";
        dom.submitBtn.textContent = "Save member";
        openModal(dom.modal);
    }

    function openEdit(member) {
        clearFormErrors(dom.form);
        fields.id.value = member.id ?? "";
        fields.name.value = member.fullName ?? "";
        fields.email.value = member.email ?? "";
        fields.phone.value = member.phone ?? "";
        fields.address.value = member.address ?? "";

        document.getElementById("memberModalTitle").textContent = "Edit member";
        dom.submitBtn.textContent = "Save changes";
        openModal(dom.modal);
    }

    async function submitForm(event) {
        event.preventDefault();
        clearFormErrors(dom.form);

        if (!validateRequired(dom.form)) {
            showFormError(dom.form, "Please fill in all required fields.");
            return;
        }

        if (!validateEmail(fields.email)) {
            showFormError(dom.form, "Please correct the highlighted fields.");
            return;
        }

        const payload = {
            fullName: fields.name.value.trim(),
            email: fields.email.value.trim(),
            phone: fields.phone.value.trim(),
            address: fields.address.value.trim()
        };

        const editingId = fields.id.value;

        try {
            await withBusy(dom.submitBtn, async () => {
                if (editingId) {
                    await window.API.put(`/members/${encodeURIComponent(editingId)}`, payload);
                } else {
                    await window.API.post("/members", payload);
                }
            }, "Saving…");

            toast("success",
                editingId ? "Member details updated." : "Member registered successfully.",
                editingId ? "Member updated" : "Member created");
            closeModal(dom.modal);
            loadMembers();
        } catch (error) {
            showFormError(dom.form, error.message);
            toast("error", error.message, "Could not save member");
        }
    }

    /* ======================================================
       Delete
       ====================================================== */
    async function removeMember(member) {
        const confirmed = await confirmDialog({
            title: "Delete this member?",
            message: `${member.fullName || "This member"} will be permanently removed from the directory. This action cannot be undone.`,
            confirmText: "Delete member"
        });
        if (!confirmed) return;

        try {
            await window.API.delete(`/members/${encodeURIComponent(member.id)}`);
            toast("success", `${member.fullName || "Member"} was deleted.`, "Member deleted");
            loadMembers();
        } catch (error) {
            toast("error", error.message, "Could not delete member");
        }
    }

    /* ======================================================
       Filters
       ====================================================== */
    function clearFilters() {
        state.search = "";
        state.page = 0;
        if (dom.searchInput) dom.searchInput.value = "";
        loadMembers();
    }

    function bindEvents() {
        dom.searchInput?.addEventListener("input", debounce(() => {
            state.search = dom.searchInput.value.trim();
            state.page = 0;
            loadMembers();
        }, 400));

        dom.searchInput?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                state.search = dom.searchInput.value.trim();
                state.page = 0;
                loadMembers();
            }
        });

        dom.clearFiltersBtn?.addEventListener("click", clearFilters);
        dom.addMemberBtn?.addEventListener("click", openAdd);
        dom.form?.addEventListener("submit", submitForm);

        // Live email validation feedback.
        fields.email?.addEventListener("blur", () => {
            if (fields.email.value.trim()) validateEmail(fields.email);
        });

        bindAutoClearError(dom.form);
    }

    /* ======================================================
       Init
       ====================================================== */
    document.addEventListener("DOMContentLoaded", () => {
        initModal(dom.modal);
        bindEvents();
        loadMembers();
    });
})();
