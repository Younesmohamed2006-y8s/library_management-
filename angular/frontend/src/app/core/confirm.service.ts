import { Injectable, signal } from '@angular/core';

export interface ConfirmState {
  message: string;
  confirmLabel: string;
  resolve: (confirmed: boolean) => void;
}

/** بديل لـ window.confirm بواجهة من نفس تصميم التطبيق */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);

  ask(message: string, confirmLabel = 'حذف'): Promise<boolean> {
    return new Promise<boolean>((resolve) => this.state.set({ message, confirmLabel, resolve }));
  }

  answer(confirmed: boolean): void {
    const current = this.state();
    this.state.set(null);
    current?.resolve(confirmed);
  }
}
