/** يرجع دالة بتستنى `delay` ملي ثانية بعد آخر نداء قبل ما تنفّذ */
export function debounce(action: () => void, delay = 300): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return () => {
    clearTimeout(timer);
    timer = setTimeout(action, delay);
  };
}
