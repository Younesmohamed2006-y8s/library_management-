/**
 * dashboard.js
 * Loads library statistics and recent borrowing activity from the
 * backend (GET /dashboard/stats, GET /borrowings).
 */
(function () {
    "use strict";

    const { el, toast, formatDate, formatNumber, borrowingStatus, renderSkeletonRows } = window.UI;

    /* ======================================================
       Statistics cards
       ====================================================== */

    /** Card definitions – value keys match the backend response. */
    const STAT_CARDS = [
        { key: "totalBooks",       label: "Total books",        icon: "book",    tone: "blue"  },
        { key: "totalCopies",      label: "Total copies",       icon: "layers",  tone: "slate" },
        { key: "availableCopies",  label: "Available copies",   icon: "check",   tone: "green" },
        { key: "borrowedCopies",   label: "Borrowed copies",    icon: "arrow",   tone: "amber" },
        { key: "totalMembers",     label: "Total members",      icon: "users",   tone: "blue"  },
        { key: "activeBorrowings", label: "Active borrowings",  icon: "clock",   tone: "slate" },
        { key: "overdueBorrowings",label: "Overdue borrowings", icon: "alert",   tone: "red"   }
    ];

    const STAT_ICONS = {
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
        layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
        arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>',
        users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
        clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
        alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
    };

    const statsGrid = document.getElementById("statsGrid");

    /** Render all statistic cards in their loading state. */
    function renderStatsSkeleton() {
        if (!statsGrid) return;
        statsGrid.textContent = "";
        STAT_CARDS.forEach((card) => {
            const item = el("article", "stat-card");

            const icon = el("span", `stat-icon stat-icon--${card.tone}`);
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = STAT_ICONS[card.icon];

            const body = el("div", "stat-body");
            const label = el("p", "stat-label", card.label);
            const value = el("p", "stat-value stat-value--loading", "···");

            body.append(label, value);
            item.append(icon, body);
            statsGrid.appendChild(item);
        });
    }

    /** Fill the statistic cards with backend values. */
    function renderStats(stats) {
        if (!statsGrid) return;
        statsGrid.textContent = "";

        STAT_CARDS.forEach((card) => {
            const item = el("article", "stat-card");

            const icon = el("span", `stat-icon stat-icon--${card.tone}`);
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = STAT_ICONS[card.icon];

            const body = el("div", "stat-body");
            body.append(
                el("p", "stat-label", card.label),
                el("p", "stat-value", formatNumber(stats[card.key]))
            );

            item.append(icon, body);
            statsGrid.appendChild(item);
        });
    }

    /** Show a compact error message inside the stats grid. */
    function renderStatsError(message) {
        if (!statsGrid) return;
        statsGrid.textContent = "";
        const item = el("article", "stat-card");
        item.style.gridColumn = "1 / -1";
        item.style.justifyContent = "center";
        item.style.textAlign = "center";
        item.append(
            el("p", "stat-label", "Statistics unavailable"),
            el("p", "cell-sub", message)
        );
        statsGrid.appendChild(item);
    }

    /* ======================================================
       Recent borrowing activity
       ====================================================== */

    const recentWrap = document.getElementById("recentActivity");

    function renderRecentSkeleton() {
        if (!recentWrap) return;
        recentWrap.textContent = "";
        const table = document.createElement("table");
        table.className = "table";
        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");
        ["Book", "Member", "Status", "Borrowed", "Due"].forEach((label) => {
            const th = document.createElement("th");
            th.scope = "col";
            th.textContent = label;
            headRow.appendChild(th);
        });
        thead.appendChild(headRow);

        const tbody = document.createElement("tbody");
        table.append(thead, tbody);
        recentWrap.appendChild(table);
        renderSkeletonRows(tbody, 5, 4);
    }

    /** Display the latest borrowings (newest first, max 5). */
    function renderRecent(records) {
        if (!recentWrap) return;
        recentWrap.textContent = "";

        const items = [...records]
            .sort((a, b) => new Date(b.borrowDate || 0) - new Date(a.borrowDate || 0))
            .slice(0, 5);

        if (items.length === 0) {
            const empty = el("div", "table-state");
            empty.append(
                el("h4", null, "No borrowing activity yet"),
                el("p", null, "Once members start borrowing books, the latest records will appear here.")
            );
            recentWrap.appendChild(empty);
            return;
        }

        const table = document.createElement("table");
        table.className = "table";

        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");
        ["Book", "Member", "Status", "Borrowed", "Due"].forEach((label) => {
            const th = document.createElement("th");
            th.scope = "col";
            th.textContent = label;
            headRow.appendChild(th);
        });
        thead.appendChild(headRow);

        const tbody = document.createElement("tbody");
        items.forEach((record) => {
            const status = borrowingStatus(record);
            const tr = document.createElement("tr");
            if (status === "OVERDUE") tr.className = "row--overdue";

            // Book cell
            const bookCell = document.createElement("td");
            const bookText = el("div", "cell-text");
            bookText.append(
                el("span", "cell-title", record.bookTitle || record.book?.title || "—"),
                el("span", "cell-sub", record.bookAuthor || record.book?.author || "")
            );
            bookCell.appendChild(bookText);

            // Member cell
            const memberCell = document.createElement("td");
            memberCell.textContent = record.memberName || record.member?.fullName || "—";

            // Status cell
            const statusCell = document.createElement("td");
            statusCell.appendChild(statusBadge(status));

            // Dates
            const borrowedCell = document.createElement("td");
            borrowedCell.className = "cell-muted";
            borrowedCell.textContent = formatDate(record.borrowDate);

            const dueCell = document.createElement("td");
            dueCell.className = "cell-muted";
            dueCell.textContent = formatDate(record.dueDate);

            tr.append(bookCell, memberCell, statusCell, borrowedCell, dueCell);
            tbody.appendChild(tr);
        });

        table.append(thead, tbody);
        recentWrap.appendChild(table);
    }

    /** Build a status badge element (safe: text comes from a fixed set). */
    function statusBadge(status) {
        const map = {
            ACTIVE: ["badge--active", "Active"],
            OVERDUE: ["badge--overdue", "Overdue"],
            RETURNED: ["badge--returned", "Returned"]
        };
        const [className, label] = map[status] || ["badge--neutral", status];
        return el("span", `badge ${className}`, label);
    }

    function renderRecentError(message) {
        if (!recentWrap) return;
        recentWrap.textContent = "";
        const empty = el("div", "table-state");
        empty.append(
            el("h4", null, "Could not load recent activity"),
            el("p", null, message)
        );
        recentWrap.appendChild(empty);
    }

    /* ======================================================
       Data loading
       ====================================================== */

    async function loadDashboard() {
        renderStatsSkeleton();
        renderRecentSkeleton();

        const [statsResult, borrowingsResult] = await Promise.allSettled([
            window.API.get("/dashboard/stats"),
            window.API.get(window.API.buildQuery("/borrowings", { page: 0, size: 50 }))
        ]);

        if (statsResult.status === "fulfilled") {
            renderStats(statsResult.value || {});
        } else {
            renderStatsError(statsResult.reason.message);
            toast("error", statsResult.reason.message, "Backend connection failed");
        }

        if (borrowingsResult.status === "fulfilled") {
            const page = window.API.normalizePage(borrowingsResult.value);
            renderRecent(page.content);
        } else {
            renderRecentError(borrowingsResult.reason.message);
        }
    }

    /* ======================================================
       Init
       ====================================================== */
    document.addEventListener("DOMContentLoaded", () => {
        const refreshBtn = document.getElementById("refreshBtn");
        if (refreshBtn) {
            refreshBtn.addEventListener("click", () => {
                window.UI.withBusy(refreshBtn, loadDashboard, "Refreshing…");
            });
        }
        loadDashboard();
    });
})();
