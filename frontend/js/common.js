/**
 * common.js
 * Shared UI behaviour used by every page:
 * navigation, modals, confirmations, toasts, formatting,
 * pagination and loading/empty states.
 */
(function () {
    "use strict";

    /* ======================================================
       Icons (static markup only – never contains API data)
       ====================================================== */
    const ICONS = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
        alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
    };

    /* ======================================================
       Navigation
       ====================================================== */

    /** Highlight the sidebar link matching the current page. */
    function setActiveNav() {
        const page = window.location.pathname.split("/").pop() || "index.html";
        document.querySelectorAll(".nav-link").forEach((link) => {
            const target = link.getAttribute("href").split("/").pop();
            link.classList.toggle("active", target === page);
        });
    }

    /** Mobile sidebar: toggle button + overlay + Escape to close. */
    function initSidebar() {
        const sidebar = document.getElementById("sidebar");
        const toggle = document.getElementById("menuToggle");
        const overlay = document.getElementById("sidebarOverlay");
        if (!sidebar || !toggle || !overlay) return;

        const open = () => {
            sidebar.classList.add("open");
            overlay.hidden = false;
            toggle.setAttribute("aria-expanded", "true");
        };

        const close = () => {
            sidebar.classList.remove("open");
            overlay.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
        };

        toggle.addEventListener("click", () => {
            sidebar.classList.contains("open") ? close() : open();
        });
        overlay.addEventListener("click", close);
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && sidebar.classList.contains("open")) close();
        });
    }

    /** Render today's date in the topbar. */
    function initTopbarDate() {
        const el = document.getElementById("topbarDate");
        if (!el) return;
        el.textContent = new Date().toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    /* ======================================================
       Toasts
       ====================================================== */

    /**
     * Show a toast notification.
     * @param {"success"|"error"|"warning"|"info"} type
     * @param {string} message  Main message (plain text).
     * @param {string} [title]  Optional heading.
     * @param {number} [duration] Auto-dismiss delay in ms (0 = sticky).
     */
    function toast(type, message, title, duration = 4000) {
        const container = document.getElementById("toastContainer");
        if (!container) return;

        const safeType = ["success", "error", "warning", "info"].includes(type) ? type : "info";

        const element = document.createElement("div");
        element.className = `toast toast--${safeType}`;
        element.setAttribute("role", "status");

        const icon = document.createElement("span");
        icon.className = "toast-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = ICONS[safeType];

        const body = document.createElement("div");
        body.className = "toast-body";

        if (title) {
            const heading = document.createElement("p");
            heading.className = "toast-title";
            heading.textContent = title;
            body.appendChild(heading);
        }

        const text = document.createElement("p");
        text.className = "toast-message";
        text.textContent = message;
        body.appendChild(text);

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "toast-close";
        closeBtn.setAttribute("aria-label", "Dismiss notification");
        closeBtn.innerHTML = ICONS.close;

        const remove = () => {
            if (!element.isConnected) return;
            element.classList.add("leaving");
            element.addEventListener("animationend", () => element.remove(), { once: true });
            // Fallback in case animations are disabled.
            setTimeout(() => element.remove(), 300);
        };

        closeBtn.addEventListener("click", remove);
        element.append(icon, body, closeBtn);
        container.appendChild(element);

        if (duration > 0) setTimeout(remove, duration);
    }

    /* ======================================================
       Modals
       ====================================================== */

    let activeModal = null;
    let lastFocusedElement = null;

    const FOCUSABLE_SELECTOR =
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    /**
     * Open a modal dialog (element with the .modal class).
     * Keeps focus inside the dialog and restores it on close.
     */
    function openModal(modal) {
        if (!modal) return;
        lastFocusedElement = document.activeElement;
        modal.hidden = false;
        activeModal = modal;
        document.body.style.overflow = "hidden";

        const firstField = modal.querySelector(".modal-body input:not([type=hidden]), .modal-body select, .modal-body textarea");
        const firstFocusable = modal.querySelector(FOCUSABLE_SELECTOR);
        (firstField || firstFocusable)?.focus();
    }

    /** Close the given modal (or the currently active one). */
    function closeModal(modal) {
        const target = modal || activeModal;
        if (!target) return;
        target.hidden = true;
        if (activeModal === target) activeModal = null;
        document.body.style.overflow = "";
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
            lastFocusedElement.focus();
        }
        lastFocusedElement = null;
    }

    /** Wire up backdrop/close buttons and keyboard handling for a modal. */
    function initModal(modal, onClose) {
        if (!modal) return;

        modal.querySelectorAll("[data-close-modal]").forEach((el) => {
            el.addEventListener("click", () => {
                closeModal(modal);
                if (typeof onClose === "function") onClose();
            });
        });

        modal.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                closeModal(modal);
                if (typeof onClose === "function") onClose();
                return;
            }

            // Simple focus trap.
            if (event.key === "Tab") {
                const focusables = Array.from(modal.querySelectorAll(FOCUSABLE_SELECTOR))
                    .filter((el) => el.offsetParent !== null);
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    /* ======================================================
       Confirmation dialog
       ====================================================== */

    /**
     * Show a confirmation dialog and resolve with true/false.
     * @param {{title?:string, message:string, confirmText?:string,
     *          cancelText?:string, danger?:boolean}} options
     * @returns {Promise<boolean>}
     */
    function confirmDialog(options = {}) {
        return new Promise((resolve) => {
            const overlay = document.createElement("div");
            overlay.className = "confirm";
            overlay.setAttribute("role", "alertdialog");
            overlay.setAttribute("aria-modal", "true");

            const backdrop = document.createElement("div");
            backdrop.className = "confirm-backdrop";

            const panel = document.createElement("div");
            panel.className = "confirm-panel";

            const icon = document.createElement("div");
            icon.className = "confirm-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = ICONS.alert;

            const title = document.createElement("h3");
            title.className = "confirm-title";
            title.textContent = options.title || "Are you sure?";

            const text = document.createElement("p");
            text.className = "confirm-text";
            text.textContent = options.message || "";

            const actions = document.createElement("div");
            actions.className = "confirm-actions";

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn btn-outline";
            cancelBtn.textContent = options.cancelText || "Cancel";

            const confirmBtn = document.createElement("button");
            confirmBtn.type = "button";
            confirmBtn.className = `btn ${options.danger === false ? "btn-primary" : "btn-danger"}`;
            confirmBtn.textContent = options.confirmText || "Delete";

            const previousFocus = document.activeElement;
            const previousOverflow = document.body.style.overflow;

            const cleanup = (result) => {
                document.removeEventListener("keydown", onKey);
                overlay.remove();
                document.body.style.overflow = previousOverflow;
                if (previousFocus && typeof previousFocus.focus === "function") {
                    previousFocus.focus();
                }
                resolve(result);
            };

            const onKey = (event) => {
                if (event.key === "Escape") cleanup(false);
                if (event.key === "Tab") {
                    event.preventDefault();
                    (document.activeElement === confirmBtn ? cancelBtn : confirmBtn).focus();
                }
            };

            cancelBtn.addEventListener("click", () => cleanup(false));
            confirmBtn.addEventListener("click", () => cleanup(true));
            backdrop.addEventListener("click", () => cleanup(false));
            document.addEventListener("keydown", onKey);

            actions.append(cancelBtn, confirmBtn);
            panel.append(icon, title, text, actions);
            overlay.append(backdrop, panel);
            document.body.appendChild(overlay);
            document.body.style.overflow = "hidden";
            confirmBtn.focus();
        });
    }

    /* ======================================================
       Formatting helpers
       ====================================================== */

    /** Format an ISO date string for display, e.g. "Dec 25, 2026". */
    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return String(value);
        return date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    /** Format a number with locale grouping (1,250). */
    function formatNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) ? number.toLocaleString() : "0";
    }

    /** Today's date as yyyy-MM-dd (for <input type="date">). */
    function todayISO() {
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${now.getFullYear()}-${month}-${day}`;
    }

    /** Default due date: 14 days from today. */
    function defaultDueDateISO() {
        const date = new Date();
        date.setDate(date.getDate() + 14);
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${date.getFullYear()}-${month}-${day}`;
    }

    /**
     * Derive a borrowing status from the record.
     * The backend may expose `status` directly; otherwise it is
     * inferred from returnDate and dueDate.
     */
    function borrowingStatus(record) {
        if (!record) return "ACTIVE";
        if (typeof record.status === "string" && record.status) {
            return record.status.toUpperCase();
        }
        if (record.returnDate) return "RETURNED";
        if (record.dueDate && new Date(record.dueDate) < startOfToday()) {
            return "OVERDUE";
        }
        return "ACTIVE";
    }

    function startOfToday() {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        return now;
    }

    /* ======================================================
       Buttons & loading helpers
       ====================================================== */

    /**
     * Disable a button while a request is in flight to prevent
     * duplicate submissions. Restores the original label afterwards.
     */
    async function withBusy(button, task, busyLabel) {
        if (!button) return task();
        const originalLabel = button.innerHTML;
        const originalDisabled = button.disabled;
        button.disabled = true;
        if (busyLabel) {
            button.textContent = busyLabel;
        }
        try {
            return await task();
        } finally {
            button.disabled = originalDisabled;
            button.innerHTML = originalLabel;
        }
    }

    /** Build skeleton placeholder rows while a table loads. */
    function renderSkeletonRows(tbody, columns, rows = 5) {
        if (!tbody) return;
        tbody.textContent = "";
        for (let i = 0; i < rows; i += 1) {
            const tr = document.createElement("tr");
            tr.className = "skeleton-row";
            for (let c = 0; c < columns; c += 1) {
                const td = document.createElement("td");
                const bar = document.createElement("span");
                bar.className = "skeleton";
                bar.style.display = "block";
                bar.style.height = "14px";
                bar.style.width = `${45 + ((i + c) % 4) * 15}%`;
                td.appendChild(bar);
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }
    }

    /* ======================================================
       Empty / error states
       ====================================================== */

    /**
     * Show the empty state block under a table.
     * @param {{el:HTMLElement, title:HTMLElement, text:HTMLElement,
     *          action:HTMLElement, heading:string, message:string,
     *          actionLabel?:string, onAction?:Function}} config
     */
    function showEmptyState(config) {
        const {
            el, title, text, action,
            heading, message, actionLabel, onAction
        } = config;

        if (!el) return;
        if (title) title.textContent = heading;
        if (text) text.textContent = message;

        if (action) {
            if (actionLabel) {
                action.textContent = actionLabel;
                action.hidden = false;
                // onclick replaces any previous handler cleanly.
                action.onclick = onAction ? () => onAction() : null;
            } else {
                action.hidden = true;
                action.onclick = null;
            }
        }

        el.hidden = false;
    }

    /** Hide the empty state block. */
    function hideEmptyState(el) {
        if (el) el.hidden = true;
    }

    /* ======================================================
       Pagination
       ====================================================== */

    /**
     * Render a pagination bar from a normalised page object.
     * Zero-based pages are used consistently, matching the backend.
     */
    function renderPagination({ nav, prevBtn, nextBtn, info, page, totalPages, totalElements, onChange }) {
        if (!nav) return;

        if (totalPages <= 1 && totalElements === 0) {
            nav.hidden = true;
            return;
        }

        nav.hidden = false;
        if (prevBtn) prevBtn.disabled = page <= 0;
        if (nextBtn) nextBtn.disabled = totalPages === 0 || page >= totalPages - 1;

        if (info) {
            info.textContent = "";
            if (totalPages > 0) {
                const strong = document.createElement("strong");
                strong.textContent = `Page ${page + 1} of ${totalPages}`;
                info.appendChild(strong);
            }
            info.append(` · ${formatNumber(totalElements)} record${totalElements === 1 ? "" : "s"}`);
        }

        // onclick (not addEventListener) so each render replaces the
        // previous handler instead of stacking duplicates.
        if (prevBtn) {
            prevBtn.onclick = () => onChange(Math.max(0, page - 1));
        }
        if (nextBtn) {
            nextBtn.onclick = () => onChange(Math.min(totalPages - 1, page + 1));
        }
    }

    /* ======================================================
       DOM helpers
       ====================================================== */

    /** Create an element with className, optional text and attributes. */
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    }

    /** Debounce a function (used for search inputs). */
    function debounce(fn, delay = 400) {
        let timer;
        return function debounced(...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    /**
     * Validate a form using its required inputs.
     * Adds/removes .input--invalid and fills .field-error messages.
     * @returns {boolean} true when every required field is filled.
     */
    function validateRequired(form) {
        let valid = true;
        form.querySelectorAll("[required]").forEach((field) => {
            const error = form.querySelector(`[data-error-for="${field.id}"]`);
            const empty = !String(field.value || "").trim();
            field.classList.toggle("input--invalid", empty);
            if (error) error.textContent = empty ? "This field is required." : "";
            if (empty) valid = false;
        });
        return valid;
    }

    /** Validate an email input and show a field-level message. */
    function validateEmail(field) {
        const error = field.closest(".field")?.querySelector(".field-error");
        const value = String(field.value || "").trim();
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        field.classList.toggle("input--invalid", value !== "" && !ok);
        if (error) error.textContent = value !== "" && !ok ? "Enter a valid email address." : "";
        return ok;
    }

    /** Clear every validation message inside a form. */
    function clearFormErrors(form) {
        form.querySelectorAll(".input--invalid").forEach((f) => f.classList.remove("input--invalid"));
        form.querySelectorAll(".field-error").forEach((e) => { e.textContent = ""; });
        const formError = form.querySelector(".form-error");
        if (formError) formError.textContent = "";
    }

    /** Show a form-level error banner. */
    function showFormError(form, message) {
        let banner = form.querySelector(".form-error");
        if (!banner) {
            banner = el("div", "form-error");
            banner.setAttribute("role", "alert");
            form.prepend(banner);
        }
        banner.textContent = message;
    }

    /** Remove field-level error styling when the user starts fixing input. */
    function bindAutoClearError(form) {
        form.addEventListener("input", (event) => {
            const field = event.target;
            if (field.classList && field.classList.contains("input--invalid")) {
                field.classList.remove("input--invalid");
                const error = form.querySelector(`[data-error-for="${field.id}"]`);
                if (error) error.textContent = "";
            }
        });
    }

    /* ======================================================
       Boot shared behaviour
       ====================================================== */
    document.addEventListener("DOMContentLoaded", () => {
        setActiveNav();
        initSidebar();
        initTopbarDate();
    });

    // Expose shared helpers to page scripts.
    window.UI = {
        toast,
        openModal,
        closeModal,
        initModal,
        confirmDialog,
        formatDate,
        formatNumber,
        todayISO,
        defaultDueDateISO,
        borrowingStatus,
        withBusy,
        renderSkeletonRows,
        showEmptyState,
        hideEmptyState,
        renderPagination,
        el,
        debounce,
        validateRequired,
        validateEmail,
        clearFormErrors,
        showFormError,
        bindAutoClearError
    };
})();
