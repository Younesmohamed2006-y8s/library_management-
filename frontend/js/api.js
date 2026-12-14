/**
 * api.js
 * Reusable Fetch wrapper for every backend call.
 *
 * - Adds the JSON content type only when a body is sent.
 * - Parses JSON safely (204 No Content returns null).
 * - Throws meaningful Error objects for HTTP and network failures.
 * - Converts "backend unreachable" into a clear, user-facing message.
 */
(function () {
    "use strict";

    /**
     * Perform an API request against the Spring Boot backend.
     *
     * @param {string} endpoint  Path after the base URL, e.g. "/books?page=0".
     * @param {object} options   Standard fetch options (method, body, headers...).
     * @returns {Promise<any>}   Parsed response body, or null for 204 responses.
     * @throws {Error}           HTTP errors and network/connection errors.
     */
    async function apiRequest(endpoint, options = {}) {
        const baseUrl = window.APP_CONFIG.API_BASE_URL.replace(/\/+$/, "");
        const url = `${baseUrl}${endpoint}`;

        const requestOptions = {
            ...options,
            headers: {
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        };

        let response;

        try {
            response = await fetch(url, requestOptions);
        } catch (networkError) {
            // fetch() rejects when the backend is unreachable (server down,
            // CORS blocked, no internet, ...). Never fall back to fake data.
            throw new Error(
                "Cannot reach the backend server. Make sure it is running at " +
                `${window.APP_CONFIG.API_BASE_URL} and supports CORS for this frontend.`
            );
        }

        // 204 No Content – nothing to parse (typical for DELETE).
        if (response.status === 204) {
            return null;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
                (data && data.message) ||
                `Request failed with status ${response.status}.`
            );
        }

        return data;
    }

    /** GET helper. */
    function apiGet(endpoint) {
        return apiRequest(endpoint, { method: "GET" });
    }

    /** POST helper – serialises the payload to JSON. */
    function apiPost(endpoint, body) {
        return apiRequest(endpoint, {
            method: "POST",
            body: JSON.stringify(body)
        });
    }

    /** PUT helper – serialises the payload to JSON. */
    function apiPut(endpoint, body) {
        return apiRequest(endpoint, {
            method: "PUT",
            body: JSON.stringify(body)
        });
    }

    /** DELETE helper – handles 204 responses automatically. */
    function apiDelete(endpoint) {
        return apiRequest(endpoint, { method: "DELETE" });
    }

    /**
     * Build a request path with a query string, skipping empty values.
     *
     * @param {string} endpoint Path after the base URL, e.g. "/books".
     * @param {object} params   e.g. { page: 0, search: "clean" }
     * @returns {string} "/books?page=0&search=clean" (no "?" when empty).
     */
    function buildQuery(endpoint, params = {}) {
        const search = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                search.append(key, String(value));
            }
        });
        const query = search.toString();
        return `${endpoint}${query ? `?${query}` : ""}`;
    }

    /**
     * Normalise a paginated backend response.
     * The Spring Boot contract returns { content, page, size, totalElements,
     * totalPages, first, last }. This helper also tolerates a plain array.
     */
    function normalizePage(data) {
        if (Array.isArray(data)) {
            return {
                content: data,
                page: 0,
                size: data.length,
                totalElements: data.length,
                totalPages: 1,
                first: true,
                last: true
            };
        }
        return {
            content: (data && data.content) || [],
            page: data && typeof data.page === "number" ? data.page : 0,
            size: data && typeof data.size === "number" ? data.size : 10,
            totalElements: data && typeof data.totalElements === "number" ? data.totalElements : 0,
            totalPages: data && typeof data.totalPages === "number" ? data.totalPages : 0,
            first: data ? Boolean(data.first) : true,
            last: data ? Boolean(data.last) : true
        };
    }

    // Expose the module globally so page scripts can use it directly.
    window.API = {
        request: apiRequest,
        get: apiGet,
        post: apiPost,
        put: apiPut,
        delete: apiDelete,
        buildQuery,
        normalizePage
    };
})();
