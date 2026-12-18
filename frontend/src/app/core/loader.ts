import { Signal, signal } from '@angular/core';

export interface Loader {
  /** true while the request is running. */
  loading: Signal<boolean>;
  /** Runs the task and sends any error message to onError. */
  run: (task: Promise<unknown>) => Promise<void>;
}

export function createLoader(onError: (message: string) => void): Loader {
  const loading = signal(false);

  return {
    loading: loading.asReadonly(),
    async run(task: Promise<unknown>): Promise<void> {
      loading.set(true);
      try {
        await task;
      } catch (error) {
        onError((error as Error).message);
      } finally {
        loading.set(false);
      }
    },
  };
}
