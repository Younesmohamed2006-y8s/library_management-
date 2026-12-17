import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { LibraryService } from '../../core/library.service';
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
  readonly library = inject(LibraryService);

  readonly books = this.library.books;
  readonly loading = signal(false);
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

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    try {
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  onSearch(value: string): void {
    this.searchValue.set(value);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.library.booksQuery.set(value.trim());
      this.loading.set(true);
      this.library
        .loadBooks()
        .catch((error: Error) => this.toast.error(error.message))
        .finally(() => this.loading.set(false));
    }, 300);
  }

  availableClass(book: Book): string {
    if (book.availableCopies === 0) {
      return 'out';
    }
    return book.availableCopies <= 1 ? 'warn' : 'ok';
  }

  borrowedCopies(book: Book): number {
    return book.totalCopies - book.availableCopies;
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({ title: '', author: '', isbn: '', category: '', totalCopies: 1 });
    this.formOpen.set(true);
  }

  openEdit(book: Book): void {
    this.editing.set(book);
    this.formError.set(null);
    this.form.reset({
      title: book.title,
      author: book.author ?? '',
      isbn: book.isbn ?? '',
      category: book.category ?? '',
      totalCopies: book.totalCopies,
    });
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.formError.set(null);
  }

  async submit(): Promise<void> {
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
        this.toast.ok('تم تحديث الكتاب');
      } else {
        await this.library.createBook(payload);
        this.toast.ok('تمت إضافة الكتاب');
      }
      this.close();
      await this.library.refreshAll();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  async remove(book: Book): Promise<void> {
    const confirmed = await this.confirm.ask(`حذف كتاب "${book.title}"؟`);
    if (!confirmed) {
      return;
    }
    try {
      await this.library.deleteBook(book.id);
      this.toast.ok('تم حذف الكتاب');
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
