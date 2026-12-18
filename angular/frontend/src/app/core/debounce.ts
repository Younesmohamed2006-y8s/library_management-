/** Returns a function that runs `action` once after `delay` ms of silence. */
export function debounce(action: () => void, delay = 300): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return () => {
    clearTimeout(timer);
    timer = setTimeout(action, delay);
  };
}
