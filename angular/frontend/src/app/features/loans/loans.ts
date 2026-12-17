import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { addDays, todayIso } from '../../core/dates';
import { LibraryService } from '../../core/library.service';
import { Loan, LoanStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';

interface StatusBadge {
  label: string;
  css: string;
}

const FILTERS: { value: LoanStatus; label: string }[] = [
  { value: 'all', label: 'كل الإعارات' },
  { value: 'active', label: 'النشطة' },
  { value: 'overdue', label: 'المتأخرة' },
  { value: 'returned', label: 'المرتجعة' },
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
  readonly library = inject(LibraryService);

  readonly filters = FILTERS;
  readonly loans = this.library.loans;
  readonly filter = this.library.loansFilter;
  readonly availableBooks = computed(() =>
    this.library.allBooks().filter((book) => book.availableCopies > 0),
  );
  readonly members = this.library.allMembers;

  readonly loading = signal(false);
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
    this.loading.set(true);
    try {
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  onFilterChange(value: string): void {
    this.filter.set(value as LoanStatus);
    this.loading.set(true);
    this.library
      .loadLoans()
      .catch((error: Error) => this.toast.error(error.message))
      .finally(() => this.loading.set(false));
  }

  status(loan: Loan): StatusBadge {
    if (loan.returnDate) {
      return { label: 'مرتجع', css: 'badge info' };
    }
    if (loan.dueDate < todayIso()) {
      return { label: 'متأخر', css: 'badge out' };
    }
    return { label: 'معار', css: 'badge ok' };
  }

  openCreate(): void {
    const books = this.availableBooks();
    const members = this.members();
    if (members.length === 0) {
      this.toast.error('أضف عضواً أولاً قبل الإعارة');
      return;
    }
    if (books.length === 0) {
      this.toast.error('لا توجد نسخ متاحة حالياً');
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
      this.toast.ok('تم تسجيل الإعارة');
      this.close();
      await this.library.refreshAll();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  async returnLoan(loan: Loan): Promise<void> {
    try {
      await this.library.returnLoan(loan.id);
      this.toast.ok('تم إرجاع الكتاب');
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }

  async remove(loan: Loan): Promise<void> {
    const confirmed = await this.confirm.ask(`حذف سجل الإعارة رقم ${loan.id}؟`);
    if (!confirmed) {
      return;
    }
    try {
      await this.library.deleteLoan(loan.id);
      this.toast.ok('تم حذف سجل الإعارة');
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
