import { Injectable, signal } from '@angular/core';

export interface ConfirmState {
  message: string;
  confirmLabel: string;
  resolve: (confirmed: boolean) => void;
}

/** A small replacement for window.confirm with the same app style. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);

  ask(message: string, confirmLabel = 'Yes'): Promise<boolean> {
    return new Promise<boolean>((resolve) => this.state.set({ message, confirmLabel, resolve }));
  }

  answer(confirmed: boolean): void {
    const current = this.state();
    this.state.set(null);
    current?.resolve(confirmed);
  }
}
