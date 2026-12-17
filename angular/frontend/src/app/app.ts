import { Component, inject, signal } from '@angular/core';

import { ConfirmService } from './core/confirm.service';
import { LibraryService } from './core/library.service';
import { ToastService } from './core/toast.service';
import { BooksComponent } from './features/books/books';
import { LoansComponent } from './features/loans/loans';
import { MembersComponent } from './features/members/members';

export type Tab = 'books' | 'members' | 'loans';

@Component({
  selector: 'app-root',
  imports: [BooksComponent, MembersComponent, LoansComponent],
  templateUrl: './app.html',
})
export class App {
  readonly library = inject(LibraryService);
  readonly toast = inject(ToastService);
  readonly confirm = inject(ConfirmService);

  readonly tab = signal<Tab>('books');
  readonly stats = this.library.stats;

  select(tab: Tab): void {
    this.tab.set(tab);
  }
}
