# Library Management System - Spring Boot + Angular

A full library management project: a Spring Boot REST API backend and an Angular frontend with an English UI.
The backend follows the same structure used in the course lectures: `controller`, `model`, `Repository`, and `service` (interface + implementation).

## Features

- **Books:** table of all books, add, edit, delete with confirmation, and search by title, author, ISBN, or category.
- **Members:** table of members, add, edit, delete with confirmation, and search by name, email, or phone.
- **Loans:** borrow a book for a member, return the book, delete a record, and filter (All / Active / Overdue / Returned).
- **Header:** live counters (books, available copies, members, active loans, overdue loans) that update after every action.
- English toast messages and confirmation dialogs.

## Stack

| Part | Technology |
| --- | --- |
| Backend | Spring Boot 2.7.18, Java 11, Spring Data JPA, MySQL 8 |
| Frontend | Angular 22.3, TypeScript 6, standalone components + signals, HttpClient |
| API | REST, JSON |

## Requirements

- JDK 11 or newer.
- Node.js 20 or newer with npm.
- MySQL 8 running on port 3307 with a database named `library_angular_db`.
- No Maven install needed - the project includes `mvnw`.

## Run - Development (`ng serve` + proxy)

Both sides run at the same time, and changes to Angular code show up immediately.

```bash
# Terminal 1: backend on port 8090
# MySQL password comes from the DB_PASSWORD environment variable
# PowerShell: $env:DB_PASSWORD = "your-password"
export DB_PASSWORD=your-password
cd backend
./mvnw spring-boot:run
```

```bash
# Terminal 2: frontend on port 4200
cd frontend
npm install
npm start
```

Open `http://localhost:4200`.

`npm start` runs `ng serve`, and `frontend/proxy.conf.json` forwards `/book`, `/member`, and `/loan` to `http://localhost:8090`.

## Run - Production build (single port)

The Angular build goes to `backend/src/main/resources/static`, then Spring Boot serves the page and the API from the same port.

```bash
cd frontend
npm install
npm run build      # output -> ../backend/src/main/resources/static
cd ../backend
./mvnw spring-boot:run
```

Open `http://localhost:8090`.

> Important: `backend/src/main/resources/static` is build output, not hand-written code. Edit `frontend/src` and run `npm run build` again.

## Project structure

```
library-management/
├── backend/                         <- Spring Boot project (REST API + MySQL)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/main/
│       ├── java/com/library/management/
│       │   ├── LibraryApplication.java
│       │   ├── config/              <- DataInitializer (sample data) + WebConfig (CORS)
│       │   ├── controller/          <- BookController, MemberController, LoanController, GlobalExceptionHandler
│       │   ├── model/               <- Book, Member, Loan, ApiError
│       │   ├── Repository/          <- BookRepository, MemberRepository, LoanRepository
│       │   └── service/             <- BookService/Impl, MemberService/Impl, LoanService/Impl, ApiException
│       └── resources/
│           ├── application.properties
│           └── static/              <- npm run build output
├── frontend/                        <- Angular project
│   ├── angular.json                 <- build output goes to ../backend/src/main/resources/static
│   ├── proxy.conf.json              <- forwards /book, /member, /loan to localhost:8090
│   ├── package.json
│   └── src/
│       ├── index.html
│       ├── styles.css
│       └── app/
│           ├── app.ts / app.html    <- header, statistics, tabs, toast and confirm dialog
│           ├── core/                <- models, library.service, toast, confirm, dates, debounce, loader
│           └── features/
│               ├── books/           <- books screen
│               ├── members/         <- members screen
│               └── loans/           <- loans screen
└── README.md
```

## REST API

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/book/create` | Add a book |
| `GET` | `/book/get-all?keyword=` | All books or search by title/author/ISBN/category |
| `GET` | `/book/get-by-id/{id}` | One book |
| `PUT` | `/book/update/{id}` | Update a book |
| `DELETE` | `/book/delete/{id}` | Delete a book (blocked if it has active loans) |
| `POST` | `/member/create` | Add a member |
| `GET` | `/member/get-all?keyword=` | All members or search by name/email/phone |
| `GET` | `/member/get-by-id/{id}` | One member |
| `PUT` | `/member/update/{id}` | Update a member |
| `DELETE` | `/member/delete/{id}` | Delete a member (blocked if they have active loans) |
| `POST` | `/loan/create` | Create a loan: `{ "bookId": 1, "memberId": 2, "dueDate": "2026-12-29" }` |
| `GET` | `/loan/get-all?status=` | Loans with filter `all`, `active`, `overdue`, or `returned` |
| `GET` | `/loan/get-by-id/{id}` | One loan |
| `POST` | `/loan/return/{id}` | Return the book |
| `DELETE` | `/loan/delete/{id}` | Delete a loan record |

Rules: ISBN is unique, member email is unique, copies cannot drop below the number of borrowed copies, and any error returns JSON with an English `message` (plus `fieldErrors` for validation errors).

## Database

MySQL 8 - database `library_angular_db`; tables (`books`, `members`, `loans`) are created/updated automatically by Hibernate (`ddl-auto=update`).

- Default connection: `jdbc:mysql://127.0.0.1:3307/library_angular_db` - user `root`, password from the `DB_PASSWORD` environment variable (see `backend/src/main/resources/application.properties`).
- Sample data (5 books and 3 members) is inserted on the first run by `config/DataInitializer.java` only when the tables are empty.

## Tested

- `npm run build` succeeds (Angular 22.3).
- REST API checks: list, search, add, update, delete, borrow, return, filters, and 400/404/409 error responses.
- Browser check on `http://localhost:8090` (production build) and `http://localhost:4200` (dev mode): English UI, add/edit/delete, search, borrowing and returning, filters and statistics.
