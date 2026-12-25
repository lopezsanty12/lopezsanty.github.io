'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Persists a value in localStorage and keeps it in sync across the component.
 * Falls back to `defaultValue` silently if localStorage is unavailable
 * (private browsing restrictions, SSR, etc.).
 */
export function useLocalStorage<T extends string>(
  key: string,
  defaultValue: T,
  validValues?: readonly T[]
): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(defaultValue);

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

  return [value, set];
}
