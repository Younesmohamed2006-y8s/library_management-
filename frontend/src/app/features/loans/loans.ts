import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { addDays, todayIso } from '../../core/dates';
import { LibraryService } from '../../core/library.service';
import { createLoader } from '../../core/loader';
import { Loan, LoanStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';

const FILTERS: { value: LoanStatus; label: string }[] = [
  { value: 'all', label: 'All Loans' },
  { value: 'active', label: 'Active' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'returned', label: 'Returned' },
];

@Component({
  selector: 'app-loans',
  imports: [ReactiveFormsModule],
  templateUrl: './loans.html',
})
export class LoansComponent implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  private readonly library = inject(LibraryService);
  private readonly loader = createLoader((message) => this.toast.error(message));

  readonly filters = FILTERS;
  readonly loans = this.library.loans;
  readonly filter = this.library.loansFilter;
  readonly availableBooks = computed(() =>
    this.library.allBooks().filter((book) => book.availableCopies > 0),
  );
  readonly members = this.library.allMembers;

  readonly loading = this.loader.loading;
  readonly formOpen = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    bookId: [0, [Validators.required, Validators.min(1)]],
    memberId: [0, [Validators.required, Validators.min(1)]],
    dueDate: [addDays(todayIso(), 14), [Validators.required]],
  });

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    await this.loader.run(this.library.refreshAll());
  }

  onFilterChange(value: string): void {
    this.filter.set(value as LoanStatus);
    void this.loader.run(this.library.loadLoans());
  }

  /** The loan stores bookId/memberId only; the names come from the loaded lists. */
  bookTitle(loan: Loan): string {
    return this.library.allBooks().find((book) => book.id === loan.bookId)?.title ?? '-';
  }

  memberName(loan: Loan): string {
    return this.library.allMembers().find((member) => member.id === loan.memberId)?.name ?? '-';
  }

  /** Loan status shown in the table. */
  status(loan: Loan): string {
    if (loan.returnDate) {
      return 'Returned';
    }
    return loan.dueDate < todayIso() ? 'Overdue' : 'Borrowed';
  }

  open(): void {
    const books = this.availableBooks();
    const members = this.members();
    if (members.length === 0) {
      this.toast.error('Add at least one member first');
      return;
    }
    if (books.length === 0) {
      this.toast.error('There are no books with available copies');
      return;
    }
    this.formError.set(null);
    this.form.reset({
      bookId: books[0].id,
      memberId: members[0].id,
      dueDate: addDays(todayIso(), 14),
    });
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.formError.set(null);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    try {
      await this.library.borrow({
        bookId: Number(value.bookId),
        memberId: Number(value.memberId),
        dueDate: value.dueDate || null,
      });
      // Show all loans so the newly created loan is visible even if a filter was active.
      this.library.loansFilter.set('all');
      this.toast.ok('Loan created successfully');
      this.close();
      await this.reload();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  async returnLoan(loan: Loan): Promise<void> {
    try {
      await this.library.returnLoan(loan.id);
      this.toast.ok('Book returned successfully');
      await this.reload();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }

  async remove(loan: Loan): Promise<void> {
    if (!(await this.confirm.ask(`Delete loan #${loan.id}?`))) {
      return;
    }
    try {
      await this.library.deleteLoan(loan.id);
      this.toast.ok('Loan deleted successfully');
      await this.reload();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
