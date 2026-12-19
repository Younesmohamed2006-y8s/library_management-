import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { debounce } from '../../core/debounce';
import { LibraryService } from '../../core/library.service';
import { createLoader } from '../../core/loader';
import { Book } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-books',
  imports: [ReactiveFormsModule],
  templateUrl: './books.html',
})
export class BooksComponent implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  private readonly library = inject(LibraryService);
  private readonly loader = createLoader((message) => this.toast.error(message));

  readonly books = this.library.books;
  readonly loading = this.loader.loading;
  readonly searchValue = signal(this.library.booksQuery());
  readonly formOpen = signal(false);
  readonly editing = signal<Book | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    author: ['', [Validators.maxLength(120)]],
    isbn: ['', [Validators.maxLength(40)]],
    category: ['', [Validators.maxLength(60)]],
    totalCopies: [1, [Validators.required, Validators.min(0)]],
  });

  private readonly search = debounce(() => {
    this.library.booksQuery.set(this.searchValue().trim());
    void this.loader.run(this.library.loadBooks());
  });

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    await this.loader.run(this.library.refreshAll());
  }

  onSearch(value: string): void {
    this.searchValue.set(value);
    this.search();
  }

  borrowedCopies(book: Book): number {
    return book.totalCopies - book.availableCopies;
  }

  /** Opens the form for a new book (null) or to edit an existing book. */
  open(book: Book | null = null): void {
    this.editing.set(book);
    this.formError.set(null);
    this.form.reset({
      title: book?.title ?? '',
      author: book?.author ?? '',
      isbn: book?.isbn ?? '',
      category: book?.category ?? '',
      totalCopies: book?.totalCopies ?? 1,
    });
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.formError.set(null);
  }

  async submit(): Promise<void> {
    this.trimFields();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      title: value.title.trim(),
      author: value.author.trim() || null,
      isbn: value.isbn.trim() || null,
      category: value.category.trim() || null,
      totalCopies: Number(value.totalCopies) || 0,
    };
    const current = this.editing();
    this.saving.set(true);
    this.formError.set(null);
    try {
      if (current) {
        await this.library.updateBook(current.id, payload);
        this.toast.ok('Book updated successfully');
      } else {
        await this.library.createBook(payload);
        // Clear any active search so the newly added book is visible in the table.
        this.library.booksQuery.set('');
        this.searchValue.set('');
        this.toast.ok('Book added successfully');
      }
      this.close();
      await this.reload();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  /** Removes surrounding spaces before validation so valid data is not rejected. */
  private trimFields(): void {
    for (const key of ['title', 'author', 'isbn', 'category'] as const) {
      const control = this.form.controls[key];
      const value = control.value.trim();
      if (value !== control.value) {
        control.setValue(value);
      }
    }
  }

  async remove(book: Book): Promise<void> {
    if (!(await this.confirm.ask(`Delete book "${book.title}"?`))) {
      return;
    }
    try {
      await this.library.deleteBook(book.id);
      this.toast.ok('Book deleted successfully');
      await this.reload();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
