/**
 * One value kept for the page visit (module state): it survives components unmounting, e.g. switching
 * to My Impact and back, and is gone after a reload. For data that doesn't need loading twice.
 */
export function createVisitCache<T>() {
  let value: T | null = null;
  return {
    get: (): T | null => value,
    set: (next: T) => {
      value = next;
    },
    clear: () => {
      value = null;
    },
  };
}
