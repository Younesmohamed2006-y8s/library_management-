import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  text: string;
  type: 'ok' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal<ToastMessage | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  ok(text: string): void {
    this.show(text, 'ok');
  }

  error(text: string): void {
    this.show(text, 'error');
  }

  private show(text: string, type: ToastMessage['type']): void {
    this.message.set({ text, type });
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.message.set(null), 3200);
  }
}
