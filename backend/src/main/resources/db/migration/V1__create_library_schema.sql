-- ============================================================
-- V1: initial library management schema
-- Tables: books, members, borrowings
-- ============================================================

CREATE TABLE books (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    title            VARCHAR(255) NOT NULL,
    author           VARCHAR(255) NOT NULL,
    isbn             VARCHAR(20)  NOT NULL,
    category         VARCHAR(100) NULL,
    publisher        VARCHAR(255) NULL,
    publication_year INT          NULL,
    total_copies     INT          NOT NULL,
    available_copies INT          NOT NULL,
    description      VARCHAR(2000) NULL,
    cover_url        VARCHAR(500) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_books_isbn UNIQUE (isbn),
    CONSTRAINT chk_books_total_copies CHECK (total_copies > 0),
    CONSTRAINT chk_books_available_copies CHECK (available_copies >= 0)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE members (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    full_name  VARCHAR(255)  NOT NULL,
    email      VARCHAR(255)  NOT NULL,
    phone      VARCHAR(30)   NULL,
    address    VARCHAR(500)  NULL,
    created_at DATETIME      NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_members_email UNIQUE (email),
    INDEX idx_members_full_name (full_name),
    INDEX idx_members_email (email)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE borrowings (
    id          BIGINT NOT NULL AUTO_INCREMENT,
    book_id     BIGINT NOT NULL,
    member_id   BIGINT NOT NULL,
    borrow_date DATE   NOT NULL,
    due_date    DATE   NOT NULL,
    return_date DATE   NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_borrowings_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT,
    CONSTRAINT fk_borrowings_member FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE RESTRICT,
    INDEX idx_borrowings_book_id (book_id),
    INDEX idx_borrowings_member_id (member_id),
    INDEX idx_borrowings_due_date (due_date)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
