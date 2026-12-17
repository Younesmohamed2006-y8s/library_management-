package com.library.management.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.library.management.entity.Book;
import com.library.management.entity.Member;
import com.library.management.repository.BookRepository;
import com.library.management.repository.MemberRepository;

/**
 * Sample data so the page is not empty on first run.
 * Delete this class (or empty the lists) to start with a clean database.
 */
@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedData(BookRepository books, MemberRepository members) {
        return args -> {
            if (books.count() == 0) {
                books.save(book("مقدمة في الخوارزميات", "كورمن وليسرسون", "9780262033848", "علوم الحاسب", 3));
                books.save(book("Clean Code", "Robert C. Martin", "9780132350884", "برمجة", 2));
                books.save(book("قواعد البيانات", "راجز المصري", "9789770532379", "قواعد بيانات", 1));
                books.save(book("The Pragmatic Programmer", "Hunt & Thomas", "9780135957059", "برمجة", 2));
                books.save(book("تاريخ الحوسبة", "مجهول", "9781234567897", "تاريخ", 1));
            }
            if (members.count() == 0) {
                members.save(member("أحمد محمود", "ahmed@example.com", "01000000001"));
                members.save(member("سارة علي", "sara@example.com", "01000000002"));
                members.save(member("محمد حسن", "mohamed@example.com", "01000000003"));
            }
        };
    }

    private Book book(String title, String author, String isbn, String category, int copies) {
        Book b = new Book();
        b.setTitle(title);
        b.setAuthor(author);
        b.setIsbn(isbn);
        b.setCategory(category);
        b.setTotalCopies(copies);
        b.setAvailableCopies(copies);
        return b;
    }

    private Member member(String name, String email, String phone) {
        Member m = new Member();
        m.setName(name);
        m.setEmail(email);
        m.setPhone(phone);
        return m;
    }
}
