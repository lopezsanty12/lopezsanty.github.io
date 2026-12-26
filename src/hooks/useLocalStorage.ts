'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Persists a value in localStorage and exposes a `hydrated` flag so callers
 * avoid overwriting SSR/anti-FOUC attributes on the very first render.
 */
export function useLocalStorage<T extends string>(
  key: string,
  defaultValue: T,
  validValues?: readonly T[]
): [T, (next: T) => void, boolean] {
  const [value, setValue] = useState<T>(defaultValue);
  const [hydrated, setHydrated] = useState(false);

  // Read stored value once on mount (client only).
  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored !== null) {
        const candidate = stored as T;
        if (!validValues || validValues.includes(candidate)) {
          setValue(candidate);
        }
      }
    } catch {
      // Silently ignore storage access errors.
    } finally {
      setHydrated(true);
    }
  }, [key, validValues]);

  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // Silently ignore storage write errors.
      }
    },
    [key]
  );

  return [value, set, hydrated];
}
