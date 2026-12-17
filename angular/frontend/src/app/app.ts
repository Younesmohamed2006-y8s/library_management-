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
  { id: 'books', label: 'الكتب' },
  { id: 'members', label: 'الأعضاء' },
  { id: 'loans', label: 'الإعارة' },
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
      { label: 'كتب', value: stats.books, alert: false },
      { label: 'نسخ متاحة', value: stats.copies, alert: false },
      { label: 'أعضاء', value: stats.members, alert: false },
      { label: 'إعارات نشطة', value: stats.active, alert: false },
      { label: 'متأخرة', value: stats.overdue, alert: stats.overdue > 0 },
    ];
  });

  select(tab: Tab): void {
    this.tab.set(tab);
  }
}
