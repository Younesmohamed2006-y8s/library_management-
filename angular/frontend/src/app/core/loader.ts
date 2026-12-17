import { Signal, signal } from '@angular/core';

export interface Loader {
  /** true طول ما الطلب شغال */
  loading: Signal<boolean>;
  /** يشغّل الطلب ويظهر أي خطأ كتنبيه من غير ما يوقف باقي الصفحة */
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
