import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { todayIso } from './dates';
import {
  ApiError,
  Book,
  BookInput,
  Loan,
  LoanInput,
  LoanStatus,
  Member,
  MemberInput,
  Stats,
} from './models';

interface RequestOptions {
  body?: unknown;
  params?: Record<string, string>;
}

/**
 * كل التعامل مع REST API بتاع Spring Boot في مكان واحد.
 * البيانات محفوظة في signals، والإحصائيات محسوبة منها مباشرة.
 */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  /** حالة الواجهة: البحث والفلاتر */
  readonly booksQuery = signal('');
  readonly membersQuery = signal('');
  readonly loansFilter = signal<LoanStatus>('all');

  /** بيانات الجداول (بعد البحث والفلترة) */
  readonly books = signal<Book[]>([]);
  readonly members = signal<Member[]>([]);
  readonly loans = signal<Loan[]>([]);

  /** بيانات كاملة بدون فلترة، للإحصائيات ولقوائم الإعارة */
  readonly allBooks = signal<Book[]>([]);
  readonly allMembers = signal<Member[]>([]);
  readonly allLoans = signal<Loan[]>([]);

  readonly stats = computed<Stats>(() => {
    const books = this.allBooks();
    const loans = this.allLoans();
    const today = todayIso();
    return {
      books: books.length,
      copies: books.reduce((sum, book) => sum + (book.availableCopies ?? 0), 0),
      members: this.allMembers().length,
      active: loans.filter((loan) => loan.returnDate === null).length,
      overdue: loans.filter((loan) => loan.returnDate === null && loan.dueDate < today).length,
    };
  });

  /* ----------------------------- قراءة ----------------------------- */

  async loadBooks(): Promise<void> {
    const q = this.booksQuery().trim();
    this.books.set(await this.request<Book[]>('GET', '/books', { params: q ? { q } : {} }));
  }

  async loadMembers(): Promise<void> {
    const q = this.membersQuery().trim();
    this.members.set(await this.request<Member[]>('GET', '/members', { params: q ? { q } : {} }));
  }

  async loadLoans(): Promise<void> {
    const status = this.loansFilter();
    this.loans.set(
      await this.request<Loan[]>('GET', '/loans', { params: status === 'all' ? {} : { status } }),
    );
  }

  /** الأرقام الكاملة اللي تظهر في الهيدر */
  async refreshOverview(): Promise<void> {
    const [books, members, loans] = await Promise.all([
      this.request<Book[]>('GET', '/books'),
      this.request<Member[]>('GET', '/members'),
      this.request<Loan[]>('GET', '/loans'),
    ]);
    this.allBooks.set(books);
    this.allMembers.set(members);
    this.allLoans.set(loans);
  }

  /** إعادة تحميل كل حاجة بعد أي إضافة أو تعديل أو حذف */
  async refreshAll(): Promise<void> {
    const results = await Promise.allSettled([
      this.loadBooks(),
      this.loadMembers(),
      this.loadLoans(),
      this.refreshOverview(),
    ]);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed && failed.status === 'rejected') {
      throw failed.reason;
    }
  }

  /* ----------------------------- كتب ----------------------------- */

  createBook(input: BookInput): Promise<Book> {
    return this.request<Book>('POST', '/books', { body: input });
  }

  updateBook(id: number, input: BookInput): Promise<Book> {
    return this.request<Book>('PUT', `/books/${id}`, { body: input });
  }

  deleteBook(id: number): Promise<void> {
    return this.request<void>('DELETE', `/books/${id}`);
  }

  /* ---------------------------- أعضاء ---------------------------- */

  createMember(input: MemberInput): Promise<Member> {
    return this.request<Member>('POST', '/members', { body: input });
  }

  updateMember(id: number, input: MemberInput): Promise<Member> {
    return this.request<Member>('PUT', `/members/${id}`, { body: input });
  }

  deleteMember(id: number): Promise<void> {
    return this.request<void>('DELETE', `/members/${id}`);
  }

  /* ---------------------------- إعارة ---------------------------- */

  borrow(input: LoanInput): Promise<Loan> {
    return this.request<Loan>('POST', '/loans', { body: input });
  }

  returnLoan(id: number): Promise<Loan> {
    return this.request<Loan>('POST', `/loans/${id}/return`);
  }

  deleteLoan(id: number): Promise<void> {
    return this.request<void>('DELETE', `/loans/${id}`);
  }

  /* ---------------------------- داخلي ---------------------------- */

  private async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(options.params ?? {})) {
      params = params.set(key, value);
    }
    try {
      return await firstValueFrom(
        this.http.request<T>(method, this.base + path, {
          body: options.body ?? null,
          params,
        }),
      );
    } catch (error) {
      throw new Error(describeError(error));
    }
  }
}

/** يحوّل خطأ الـ HTTP لرسالة عربية تصلح للعرض للمستخدم */
export function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'تعذر الاتصال بالخادم، تأكد أن الخادم يعمل على المنفذ 8080';
    }
    const body = error.error as Partial<ApiError> | null;
    if (body && typeof body === 'object') {
      if (body.fieldErrors) {
        const details = Object.values(body.fieldErrors).join('، ');
        if (details) {
          return details;
        }
      }
      if (body.message) {
        return body.message;
      }
    }
    return `حدث خطأ غير متوقع (HTTP ${error.status})`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'حدث خطأ غير متوقع';
}
