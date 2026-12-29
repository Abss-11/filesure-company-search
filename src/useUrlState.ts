import { useCallback, useEffect, useRef, useState } from 'react';

const KEYS = ['q', 'state', 'status', 'from', 'to', 'sort', 'cin'] as const;
export type UrlState = Record<(typeof KEYS)[number], string>;

const PAUSE_MS = 1000;
const EMPTY: UrlState = { q: '', state: '', status: '', from: '', to: '', sort: '', cin: '' };

function read(): UrlState {
  const params = new URLSearchParams(window.location.search);
  const result = { ...EMPTY };
  for (const key of KEYS) result[key] = params.get(key) ?? '';
  return result;
}

function write(patch: Partial<UrlState>, mode: 'push' | 'replace', historyState: unknown = null) {
  const url = new URL(window.location.href);
  for (const key of KEYS) {
    const value = patch[key];
    if (value) url.searchParams.set(key, value);
    else if (value === '') url.searchParams.delete(key);
  }
  window.history[mode === 'push' ? 'pushState' : 'replaceState'](historyState, '', url);
}

/**
 * Search, filters, sort and the open company, all kept in the URL.
 * Each change is a history entry, except that a burst of typing counts as one.
 */
export function useUrlState() {
  const [values, setValues] = useState(read);
  const typing = useRef(false);
  const closing = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const endBurst = useCallback(() => {
    window.clearTimeout(timer.current);
    typing.current = false;
  }, []);

  const update = useCallback((patch: Partial<UrlState>) => {
    endBurst();
    write(patch, 'push');
    setValues(read());
  }, [endBurst]);

  const type = useCallback((q: string) => {
    write({ q }, typing.current ? 'replace' : 'push');
    setValues(read());
    window.clearTimeout(timer.current);
    typing.current = true;
    timer.current = window.setTimeout(() => (typing.current = false), PAUSE_MS);
  }, []);

  const openDetail = useCallback((cin: string) => {
    endBurst();
    write({ cin }, 'push', { detail: true });
    setValues(read());
  }, [endBurst]);

  /** Goes back if we opened the detail, so Back does not reopen it afterwards. */
  const closeDetail = useCallback(() => {
    if (closing.current) return;
    if (window.history.state?.detail) {
      closing.current = true;
      window.history.back();
    } else {
      write({ cin: '' }, 'replace'); // the page was opened on a detail link
      setValues(read());
    }
  }, []);

  const clearAll = useCallback(() => update(EMPTY), [update]);

  useEffect(() => {
    const onPopState = () => {
      endBurst();
      closing.current = false;
      setValues(read());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [endBurst]);

  return { values, type, update, openDetail, closeDetail, clearAll };
}
