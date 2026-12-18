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
 * Talks to the Spring Boot REST API and keeps the shared state as signals,
 * so every screen updates automatically after any change.
 */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);

  /** Search text and filters for each screen. */
  readonly booksQuery = signal('');
  readonly membersQuery = signal('');
  readonly loansFilter = signal<LoanStatus>('all');

  /** Data shown in the tables (after search and filters). */
  readonly books = signal<Book[]>([]);
  readonly members = signal<Member[]>([]);
  readonly loans = signal<Loan[]>([]);

  /** Full data used for the statistics and the dropdowns. */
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

  /* ----------------------------- Loading ----------------------------- */

  async loadBooks(): Promise<void> {
    const q = this.booksQuery().trim();
    this.books.set(
      await this.request<Book[]>('GET', '/book/get-all', { params: q ? { keyword: q } : {} }),
    );
  }

  async loadMembers(): Promise<void> {
    const q = this.membersQuery().trim();
    this.members.set(
      await this.request<Member[]>('GET', '/member/get-all', {
        params: q ? { keyword: q } : {},
      }),
    );
  }

  async loadLoans(): Promise<void> {
    const status = this.loansFilter();
    this.loans.set(
      await this.request<Loan[]>('GET', '/loan/get-all', {
        params: status === 'all' ? {} : { status },
      }),
    );
  }

  /** Reload the full data used by the header statistics. */
  async refreshOverview(): Promise<void> {
    const [books, members, loans] = await Promise.all([
      this.request<Book[]>('GET', '/book/get-all'),
      this.request<Member[]>('GET', '/member/get-all'),
      this.request<Loan[]>('GET', '/loan/get-all'),
    ]);
    this.allBooks.set(books);
    this.allMembers.set(members);
    this.allLoans.set(loans);
  }

  /** Reload everything after a create, update, or delete. */
  async refreshAll(): Promise<void> {
    await Promise.all([
      this.loadBooks(),
      this.loadMembers(),
      this.loadLoans(),
      this.refreshOverview(),
    ]);
  }

  /* ----------------------------- Books ----------------------------- */

  createBook(input: BookInput): Promise<Book> {
    return this.request<Book>('POST', '/book/create', { body: input });
  }

  updateBook(id: number, input: BookInput): Promise<Book> {
    return this.request<Book>('PUT', `/book/update/${id}`, { body: input });
  }

  deleteBook(id: number): Promise<void> {
    return this.request<void>('DELETE', `/book/delete/${id}`);
  }

  /* ----------------------------- Members ----------------------------- */

  createMember(input: MemberInput): Promise<Member> {
    return this.request<Member>('POST', '/member/create', { body: input });
  }

  updateMember(id: number, input: MemberInput): Promise<Member> {
    return this.request<Member>('PUT', `/member/update/${id}`, { body: input });
  }

  deleteMember(id: number): Promise<void> {
    return this.request<void>('DELETE', `/member/delete/${id}`);
  }

  /* ----------------------------- Loans ----------------------------- */

  borrow(input: LoanInput): Promise<Loan> {
    return this.request<Loan>('POST', '/loan/create', { body: input });
  }

  returnLoan(id: number): Promise<Loan> {
    return this.request<Loan>('POST', `/loan/return/${id}`);
  }

  deleteLoan(id: number): Promise<void> {
    return this.request<void>('DELETE', `/loan/delete/${id}`);
  }

  /* ----------------------------- HTTP ----------------------------- */

  private async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const params = new HttpParams({ fromObject: options.params });
    try {
      return await firstValueFrom(
        this.http.request<T>(method, path, { body: options.body ?? null, params }),
      );
    } catch (error) {
      throw new Error(describeError(error));
    }
  }
}

/** Turns the HTTP error into a readable English message. */
export function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Could not connect to the server. Make sure it is running and try again.';
    }
    const body = error.error as Partial<ApiError> | null;
    if (body && typeof body === 'object') {
      if (Array.isArray(body.errors)) {
        const details = body.errors
          .map((item) => item?.defaultMessage)
          .filter((text): text is string => !!text)
          .join(', ');
        if (details) {
          return details;
        }
      }
      if (body.message) {
        return body.message;
      }
    }
    return `Request failed (HTTP ${error.status})`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong.';
}
