import { useCallback, useEffect, useState } from 'react';

type State<T> = { data: T | null; error: string | null; loading: boolean; refreshing: boolean };

// Turns network failures into one plain-English message the screens can show.
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/network|fetch|failed to fetch|timed? ?out/i.test(msg)) {
    return "You're offline or the connection is weak. Check your internet and try again.";
  }
  return 'Something went wrong while loading. Please try again.';
}

/** Loads data once, with pull-to-refresh and retry. `load` must be stable (a module-level function or useCallback). */
export function useLoader<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ data: null, error: null, loading: true, refreshing: false });

  const run = useCallback(
    async (mode: 'initial' | 'refresh') => {
      setState((s) => ({ ...s, error: null, loading: mode === 'initial', refreshing: mode === 'refresh' }));
      try {
        const data = await load();
        setState({ data, error: null, loading: false, refreshing: false });
      } catch (e) {
        setState((s) => ({ ...s, error: friendlyError(e), loading: false, refreshing: false }));
      }
    },
    [load],
  );

  useEffect(() => {
    run('initial');
  }, [run]);

  return {
    ...state,
    refresh: useCallback(() => run('refresh'), [run]),
    retry: useCallback(() => run('initial'), [run]),
  };
}
