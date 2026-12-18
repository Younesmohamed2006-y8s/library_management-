package com.library.management.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.library.management.Repository.BookRepository;
import com.library.management.Repository.MemberRepository;
import com.library.management.model.Book;
import com.library.management.model.Member;

/**
 * Sample data so the page is not empty on the first run.
 * Delete this class (or empty the lists) to start with a clean database.
 */
@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedData(BookRepository bookRepository, MemberRepository memberRepository) {
        return args -> {
            if (bookRepository.count() == 0) {
                bookRepository.save(book("Clean Code", "Robert C. Martin", "9780132350884", "Programming", 3));
                bookRepository.save(book("The Pragmatic Programmer", "Andrew Hunt", "9780135957059", "Programming", 2));
                bookRepository.save(book("Effective Java", "Joshua Bloch", "9780134685991", "Programming", 2));
                bookRepository.save(book("Introduction to Algorithms", "Thomas H. Cormen", "9780262046305", "Computer Science", 1));
                bookRepository.save(book("Design Patterns", "Erich Gamma", "9780201633610", "Software Engineering", 1));
            }
            if (memberRepository.count() == 0) {
                memberRepository.save(member("Ahmed Ali", "ahmed@example.com", "01000000001"));
                memberRepository.save(member("Sara Mohamed", "sara@example.com", "01000000002"));
                memberRepository.save(member("Mohamed Hassan", "mohamed@example.com", "01000000003"));
            }
        };
    }

    private Book book(String title, String author, String isbn, String category, int copies) {
        Book book = new Book();
        book.setTitle(title);
        book.setAuthor(author);
        book.setIsbn(isbn);
        book.setCategory(category);
        book.setTotalCopies(copies);
        book.setAvailableCopies(copies);
        return book;
    }

    private Member member(String name, String email, String phone) {
        Member member = new Member();
        member.setName(name);
        member.setEmail(email);
        member.setPhone(phone);
        return member;
    }
}
