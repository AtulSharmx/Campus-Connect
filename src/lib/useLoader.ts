import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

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
  const request = useRef(0);

  const run = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent') => {
      const current = ++request.current;
      if (mode !== 'silent') setState((s) => ({ ...s, error: null, loading: mode === 'initial', refreshing: mode === 'refresh' }));
      try {
        const data = await load();
        if (current !== request.current) return;
        setState({ data, error: null, loading: false, refreshing: false });
      } catch (e) {
        if (current !== request.current) return;
        // A failed background reload keeps showing the data we already have.
        setState((s) => mode === 'silent' && s.data !== null
          ? { ...s, loading: false, refreshing: false }
          : { ...s, error: friendlyError(e), loading: false, refreshing: false });
      }
    },
    [load],
  );

  useEffect(() => {
    const activeRequest = request;
    run('initial');
    return () => { ++activeRequest.current; };
  }, [run]);

  return {
    ...state,
    refresh: useCallback(() => run('refresh'), [run]),
    retry: useCallback(() => run('initial'), [run]),
    /** Re-fetch without spinners, e.g. when a screen comes back into focus. */
    reload: useCallback(() => run('silent'), [run]),
  };
}

/** Calls `reload` whenever the screen comes back into focus (not on the first visit). */
export function useReloadOnFocus(reload: () => void) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      reload();
    }, [reload]),
  );
}
