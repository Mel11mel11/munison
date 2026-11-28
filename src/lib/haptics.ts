// A short vibration on phones that support it, as a quiet "done" signal. No-op elsewhere.
export function buzz(pattern: number | number[] = 25) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
