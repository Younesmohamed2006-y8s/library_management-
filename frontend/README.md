# LibraryMS – Frontend

A modern, responsive **Library Management System** frontend built with plain
**HTML5**, **CSS3** and **Vanilla JavaScript (ES6+)**. It talks to an existing
**Java Spring Boot** backend over REST.

No frameworks, no build tools, no Node.js – open the pages and go.

---

## Features

| Page | What it does |
|---|---|
| `index.html` | Dashboard with live statistics (total books, copies, available/borrowed copies, members, active & overdue borrowings), quick actions and recent borrowing activity. |
| `books.html` | Full catalogue management: table view, search by title/author/ISBN, category filter, add/edit/delete with confirmation, book details view, pagination, empty states. |
| `members.html` | Member directory: search, add/edit/delete with confirmation, registration dates, pagination. |
| `borrowing.html` | Circulation desk: borrow a book (only titles with available copies are offered), search by book or member, status filter (ACTIVE / OVERDUE / RETURNED), one-click returns with confirmation, overdue rows highlighted. |

Shared UX across all pages:

- Loading skeletons while data is fetched
- Success and error toast notifications
- Confirmation dialogs before destructive actions
- Client-side form validation with field-level messages
- Submit buttons disabled during requests (no duplicate submissions)
- Debounced search (one request per pause, not per keystroke)
- Clear connection-error message when the backend is unreachable – the app
  never silently falls back to fake data
- Responsive layout: desktop sidebar, off-canvas menu on tablet/mobile
- API data rendered with `textContent` / safe DOM methods (no untrusted HTML)

---

## Folder structure

```text
frontend/
│
├── index.html          # Dashboard
├── books.html          # Books management
├── members.html        # Members management
├── borrowing.html      # Borrowing management
│
├── css/
│   └── style.css       # Design system + all component styles
│
├── js/
│   ├── config.js       # API base URL (edit this one file to point at your backend)
│   ├── api.js          # Reusable Fetch wrapper (GET/POST/PUT/DELETE, errors, 204)
│   ├── common.js       # Shared UI: nav, modals, toasts, confirm, pagination, helpers
│   ├── dashboard.js    # Dashboard statistics + recent activity
│   ├── books.js        # Books page logic
│   ├── members.js      # Members page logic
│   └── borrowing.js    # Borrowing page logic
│
├── assets/
│   └── images/         # Static images (optional)
│
└── README.md
```

Each JavaScript file has a single responsibility. Shared behaviour lives in
`common.js`; all HTTP communication goes through `api.js`.

---

## Configuration

The backend address is defined in **one place** – `js/config.js`:

```javascript
window.APP_CONFIG = {
    API_BASE_URL: "http://localhost:8082/api/v1"
};
```

Change this value if your Spring Boot app runs on another host or port.
All requests are built as `` `${API_BASE_URL}${endpoint}` ``.

---

## How to run

1. Start the Spring Boot backend (`http://localhost:8082` on this machine —
   port `8080` is occupied by a Windows service, so `SERVER_PORT=8082` is used).
2. Open the `frontend/` folder in **VS Code**.
3. Install/enable the **Live Server** extension if you have not already.
4. Right-click `index.html` → **Open with Live Server**.
5. The app opens at something like `http://127.0.0.1:5500/index.html`.

Any static file server works just as well (`python -m http.server`, nginx, …).
Opening the HTML files directly with `file://` is **not** recommended –
Fetch requests behave inconsistently across browsers.

---

## Backend connection requirements

- The backend must expose the REST API at the configured base URL.
- The backend must allow CORS for the frontend origin (Live Server uses a
  different port than `8082`). Typical Spring Boot setup:

  ```java
  @Configuration
  public class CorsConfig implements WebMvcConfigurer {
      @Override
      public void addCorsMappings(CorsRegistry registry) {
          registry.addMapping("/api/v1/**")
                  .allowedOrigins("http://127.0.0.1:5500", "http://localhost:5500")
                  .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS");
      }
  }
  ```

- If the backend is down or CORS is misconfigured, the UI shows a clear
  connection error instead of pretending data exists.

---

## API contract used by this frontend

All requests go through `api.js`. Endpoints and JSON field names match the
backend exactly – nothing is renamed for convenience.

**Books** – `/books`, `/books/{id}` (GET, POST, PUT, DELETE)
query: `page`, `size`, `search`, `category`

**Members** – `/members`, `/members/{id}` (GET, POST, PUT, DELETE)
query: `page`, `size`, `search`

**Borrowings** – `/borrowings` (GET, POST), `/borrowings/{id}/return` (POST)
query: `page`, `size`, `search`, `status`

**Dashboard** – `/dashboard/stats` (GET)

Paginated responses are read from `content`, with `page`, `size`,
`totalElements`, `totalPages`, `first`, `last` driving the pagination bar.
Pages are **zero-based**, exactly as the backend expects.

Notes:

- `availableCopies` is never sent in book create/update payloads – the
  backend owns that field.
- Borrowing records that are past their due date and not returned are shown
  as **OVERDUE** and highlighted in the table.
- The borrow form only offers books whose `availableCopies > 0`.

---

## Project conventions

- Semantic HTML5 with accessible labels, ARIA attributes and keyboard-friendly
  dialogs (Escape closes, focus is trapped and restored).
- One shared stylesheet with CSS custom properties for the design tokens
  (colors, radii, shadows, spacing).
- `async/await` + `try/catch` for every request; errors surface as toasts or
  inline form messages.
- UI logic and API logic are separated: page scripts call `window.API.*`
  and render with `window.UI.*`.

---

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (ES2018+ with
`async/await`, optional chaining and `Promise.allSettled`).
