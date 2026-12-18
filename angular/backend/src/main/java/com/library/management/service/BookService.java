package com.library.management.service;

import java.util.List;

import com.library.management.model.Book;

public interface BookService {

    List<Book> getAllBooks(String keyword);

    Book getBookById(int id);

    Book createBook(Book book);

    Book updateBook(int id, Book book);

    void deleteBook(int id);
}
