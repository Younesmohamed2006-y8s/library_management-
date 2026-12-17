package com.library.management.entity;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

@Entity
@Table(name = "books")
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "عنوان الكتاب مطلوب")
    @Size(max = 200, message = "عنوان الكتاب أطول من المسموح")
    @Column(nullable = false, length = 200)
    private String title;

    @Size(max = 120, message = "اسم المؤلف أطول من المسموح")
    @Column(length = 120)
    private String author;

    @Size(max = 40, message = "رقم ISBN أطول من المسموح")
    @Column(length = 40, unique = true)
    private String isbn;

    @Size(max = 60, message = "التصنيف أطول من المسموح")
    @Column(length = 60)
    private String category;

    @NotNull(message = "عدد النسخ مطلوب")
    @Min(value = 0, message = "عدد النسخ لا يكون سالباً")
    @Column(nullable = false)
    private Integer totalCopies = 0;

    @NotNull
    @Min(value = 0, message = "عدد النسخ المتاحة لا يكون سالباً")
    @Column(nullable = false)
    private Integer availableCopies = 0;

    public Book() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public String getIsbn() {
        return isbn;
    }

    public void setIsbn(String isbn) {
        this.isbn = isbn;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Integer getTotalCopies() {
        return totalCopies;
    }

    public void setTotalCopies(Integer totalCopies) {
        this.totalCopies = totalCopies;
    }

    public Integer getAvailableCopies() {
        return availableCopies;
    }

    public void setAvailableCopies(Integer availableCopies) {
        this.availableCopies = availableCopies;
    }
}
