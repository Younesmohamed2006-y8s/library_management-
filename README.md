# Library Management System

A complete **Library Management System** with a professional REST backend and a
lightweight, dependency-free frontend.

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3 (Web, Data JPA, Validation), MySQL 8, Flyway, Maven |
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES6+) — no frameworks, no build tools |
| Tests | JUnit 5 + Mockito |

> **MVP note:** authentication/authorization is **not** included in this first
> version. Every endpoint is open — do not deploy publicly without adding
> security.

## Repository layout

```text
├── backend/    Spring Boot REST API  (see backend/README.md)
│               Full endpoint docs in backend/API_CONTRACT.md
├── frontend/   Static UI served by VS Code Live Server (see frontend/README.md)
├── angular/    Angular 22 UI + Spring Boot 2.7 backend version (see angular/README.md)
└── .gitignore
```

## Quick start

### 1. Database

```bash
cd backend
cp .env.example .env     # edit passwords
docker compose up -d     # starts MySQL 8 on port 3306
```

Or point the backend at any existing MySQL instance — the schema is created
automatically by **Flyway** on first start (`ddl-auto=validate`).

### 2. Backend API

```bash
cd backend
mvn clean package        # builds and runs the unit tests
mvn spring-boot:run      # API on http://localhost:8080
```

Configuration comes from environment variables (`.env.example`):
`SERVER_PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS`.

### 3. Frontend

Open the `frontend/` folder with VS Code **Live Server** (port `5500`) and make
sure `frontend/js/config.js` points at the running API:

```javascript
window.APP_CONFIG = {
    API_BASE_URL: "http://localhost:8080/api/v1"
};
```

CORS already allows `http://localhost:5500` and `http://127.0.0.1:5500`.

## Features

- **Dashboard** — live statistics (books, copies, members, active & overdue loans)
- **Books** — create / edit / delete, search by title, author or ISBN, category
  filter, availability tracking (backend-owned `availableCopies`)
- **Members** — create / edit / delete, search by name, email or phone
- **Borrowings** — borrow a book, return a book, search, status filter
  (`ALL` / `ACTIVE` / `OVERDUE` / `RETURNED`), automatic status calculation
- Business rules enforced server-side: unique ISBN/email, no deletion while
  borrowings are active, no returning twice, `totalCopies` can never drop below
  the number of borrowed copies
- Consistent JSON error envelope (400 / 404 / 409 / 500) and zero-based
  pagination on every list endpoint

## API

Base URL: `http://localhost:8080/api/v1` — see
**[backend/API_CONTRACT.md](backend/API_CONTRACT.md)** for every endpoint,
request/response example and error format. A ready-to-import Postman collection
lives in `backend/postman/`.

## Angular version

The `angular/` folder holds an Angular 22 version of the same library system
with its own Spring Boot 2.7 backend (REST under `/api`, MySQL database,
port `8090`, dev UI on `4200`). See **[angular/README.md](angular/README.md)**
for setup and run instructions.

## License

Free to use for learning and portfolio purposes.
