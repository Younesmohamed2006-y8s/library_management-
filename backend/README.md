# Library Management System – Backend

A clean, professional **Library Management System** REST API built with
**Java 21** and **Spring Boot 3**. It serves a separate vanilla
HTML/CSS/JavaScript frontend (see `../frontend`) and follows the exact
endpoint contract documented in [API_CONTRACT.md](API_CONTRACT.md).

> **MVP note:** authentication and authorization are **not** included in this
> first version. Every endpoint is open. Do not deploy this application
> publicly without adding security – it is a portfolio/learning project.

---

## Technology stack

| Layer | Choice |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 3.3 (Spring Web, Spring Data JPA, Bean Validation) |
| ORM | Hibernate (via Spring Data JPA) |
| Database | MySQL 8 |
| Migrations | Flyway |
| Build | Maven |
| Tests | JUnit 5 + Mockito |

---

## Project structure

```text
backend/
│
├── pom.xml
├── docker-compose.yml          # local MySQL for development
├── .env.example                # copy to .env and adjust
├── API_CONTRACT.md             # exact endpoint contract
├── postman/                    # ready-to-import Postman collection
│
└── src/
    ├── main/java/com/librarymanagement/
    │   ├── config/             # CORS and other configuration
    │   ├── controller/         # HTTP layer (no business logic)
    │   ├── dto/request/        # incoming payloads
    │   ├── dto/response/       # outgoing payloads
    │   ├── entity/             # JPA entities (never exposed directly)
    │   ├── exception/          # global error handling
    │   ├── mapper/             # entity <-> DTO conversion
    │   ├── repository/         # Spring Data JPA repositories
    │   ├── service/            # business rules and transactions
    │   └── LibraryManagementApplication.java
    ├── main/resources/
    │   ├── application.properties
    │   └── db/migration/       # Flyway scripts
    └── test/java/              # unit tests for business operations
```

Architecture rules followed throughout:

- **Controller** – receives requests, validates input, returns DTOs.
- **Service** – owns every business rule and transaction.
- **Repository** – database access only.
- **DTO** – the only shapes that cross the API boundary (entities are never
  serialized directly).
- Constructor-based dependency injection everywhere.

---

## Requirements

- JDK 21 or newer (the project compiles with `--release 21`)
- Maven 3.9+
- MySQL 8 **or** Docker (for the bundled `docker-compose.yml`)

---

## Database setup

### Option A – Docker (recommended)

```bash
cd backend
cp .env.example .env        # then edit the passwords
docker compose up -d
```

This starts MySQL 8 on port `3306` and creates:

- database `library_management`
- user `library_user` with the password from `.env`

### Option B – your own MySQL

Create the database and user yourself:

```sql
CREATE DATABASE library_management
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'library_user'@'%' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON library_management.* TO 'library_user'@'%';
```

Hibernate never modifies the schema (`ddl-auto=validate`): **Flyway** creates
all tables on the first start from
`src/main/resources/db/migration/`.

---

## Running the application

```bash
cd backend

# first run – downloads dependencies, runs the tests, builds the jar
mvn clean package

# start the API
mvn spring-boot:run
```

or run the packaged jar:

```bash
java -jar target/library-management-backend-1.0.0.jar
```

The API listens on **`http://localhost:8080`** by default.

> **Note for this machine:** port 8080 was already occupied by a Windows
> system service, so the app is started with `SERVER_PORT=8082` here and the
> frontend `config.js` points to `http://localhost:8082/api/v1`. On a normal
> machine the default port 8080 works out of the box – change `config.js`
> back to `8080` if you switch.

### Configuration

All settings come from environment variables (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `SERVER_PORT` | `8080` | HTTP port |
| `DB_URL` | `jdbc:mysql://localhost:3306/library_management?...` | JDBC URL |
| `DB_USERNAME` | `library_user` | database user |
| `DB_PASSWORD` | `library_pass` | database password |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5500,http://127.0.0.1:5500` | frontend origins |

Never commit a real `.env` file – it is already listed in `.gitignore`.

---

## API endpoints

Base URL: `http://localhost:8080/api/v1` – full details in
[API_CONTRACT.md](API_CONTRACT.md).

| Method | Endpoint | Description |
|---|---|---|
| GET | `/books` | list + search (`search`, `category`) + pagination |
| GET | `/books/{id}` | one book |
| POST | `/books` | create book |
| PUT | `/books/{id}` | update book |
| DELETE | `/books/{id}` | delete book (blocked while on loan) |
| GET | `/members` | list + search (`search`) + pagination |
| GET | `/members/{id}` | one member |
| POST | `/members` | create member |
| PUT | `/members/{id}` | update member |
| DELETE | `/members/{id}` | delete member (blocked while borrowing) |
| GET | `/borrowings` | list + search + status filter + pagination |
| GET | `/borrowings/{id}` | one borrowing |
| POST | `/borrowings` | borrow a book |
| POST | `/borrowings/{id}/return` | return a borrowed book |
| GET | `/dashboard/stats` | dashboard counters |

### Example requests

```bash
# Books: page 0, 10 items, search "clean", category Programming
curl "http://localhost:8080/api/v1/books?page=0&size=10&search=clean&category=Programming"

# Create a book
curl -X POST http://localhost:8080/api/v1/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Clean Code","author":"Robert C. Martin","isbn":"9780132350884",
       "category":"Programming","publisher":"Prentice Hall","publicationYear":2008,
       "totalCopies":5,"description":"A book about clean coding practices.","coverUrl":""}'

# Create a member
curl -X POST http://localhost:8080/api/v1/members \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Ahmed Mohamed","email":"ahmed@example.com",
       "phone":"01012345678","address":"Assiut, Egypt"}'

# Borrow a book
curl -X POST http://localhost:8080/api/v1/borrowings \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":1,"dueDate":"2026-12-25"}'

# Return it
curl -X POST http://localhost:8080/api/v1/borrowings/1/return

# Borrowings: overdue only
curl "http://localhost:8080/api/v1/borrowings?page=0&size=10&status=OVERDUE"

# Dashboard
curl http://localhost:8080/api/v1/dashboard/stats
```

A ready-to-import Postman collection lives in
[`postman/postman-collection.json`](postman/postman-collection.json).

---

## Connecting the frontend

1. Start MySQL and the backend (see above).
2. Open `../frontend` with VS Code **Live Server** (port `5500`).
3. Make sure `../frontend/js/config.js` points at the running API:

```javascript
window.APP_CONFIG = {
    API_BASE_URL: "http://localhost:8080/api/v1"   // 8082 on this machine
};
```

CORS already allows `http://localhost:5500` and `http://127.0.0.1:5500`.

---

## Testing

```bash
mvn test
```

Covered business operations:

- creating a book
- rejecting a duplicate ISBN
- updating book details (availability stays consistent with borrowed copies)
- rejecting a `totalCopies` reduction below borrowed copies
- creating a member / rejecting a duplicate email
- borrowing an available book (availability decreases)
- rejecting a borrow when no copies are available
- returning a book (availability increases)
- preventing a duplicate return
- preventing deletion of books/members with active borrowings

---

## License

Free to use for learning and portfolio purposes.
