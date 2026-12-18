import { Component, computed, inject, signal } from '@angular/core';

import { ConfirmService } from './core/confirm.service';
import { LibraryService } from './core/library.service';
import { ToastService } from './core/toast.service';
import { BooksComponent } from './features/books/books';
import { LoansComponent } from './features/loans/loans';
import { MembersComponent } from './features/members/members';

export type Tab = 'books' | 'members' | 'loans';

interface StatItem {
  label: string;
  value: number;
  alert: boolean;
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'books', label: 'Books' },
  { id: 'members', label: 'Members' },
  { id: 'loans', label: 'Loans' },
];

@Component({
  selector: 'app-root',
  imports: [BooksComponent, MembersComponent, LoansComponent],
  templateUrl: './app.html',
})
export class App {
  readonly toast = inject(ToastService);
  readonly confirm = inject(ConfirmService);
  private readonly library = inject(LibraryService);

  readonly tabs = TABS;
  readonly tab = signal<Tab>('books');

  readonly stats = computed<StatItem[]>(() => {
    const stats = this.library.stats();
    return [
      { label: 'Books', value: stats.books, alert: false },
      { label: 'Available Copies', value: stats.copies, alert: false },
      { label: 'Members', value: stats.members, alert: false },
      { label: 'Active Loans', value: stats.active, alert: false },
      { label: 'Overdue', value: stats.overdue, alert: stats.overdue > 0 },
    ];
  });

  select(tab: Tab): void {
    this.tab.set(tab);
  }
}
