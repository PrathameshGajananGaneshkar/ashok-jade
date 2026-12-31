import {useCallback, useEffect, useRef, useState} from 'react';
import type {RatesSnapshot} from '../types';

const CACHE_KEY = 'rajureshwar_cached_rates_v1';

function readCachedRates(): RatesSnapshot | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RatesSnapshot;
    if (
      parsed &&
      typeof parsed.gold24k?.base === 'number' &&
      typeof parsed.gold22k?.base === 'number' &&
      typeof parsed.silver?.base === 'number'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedRates(rates: RatesSnapshot): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(rates));
  } catch {
    // Ignore storage quota errors
  }
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function useLiveRates() {
  const isOnline = useOnlineStatus();
  const [rates, setRates] = useState<RatesSnapshot | null>(() =>
    typeof window !== 'undefined' ? readCachedRates() : null,
  );
  const [loading, setLoading] = useState<boolean>(() =>
    typeof window !== 'undefined' ? readCachedRates() === null : true,
  );
  const [isStale, setIsStale] = useState<boolean>(!isOnline);
  const [lastFlashKey, setLastFlashKey] = useState<number>(0);
  const [streamConnected, setStreamConnected] = useState<boolean>(false);
  const prevUpdatedAtRef = useRef<string | null>(rates?.updatedAt ?? null);

  const applyRates = useCallback((next: RatesSnapshot, fromLive: boolean) => {
    setRates(next);
    writeCachedRates(next);
    setLoading(false);
    if (fromLive) {
      setIsStale(false);
    }
    if (prevUpdatedAtRef.current && prevUpdatedAtRef.current !== next.updatedAt) {
      setLastFlashKey((k) => k + 1);
    }
    prevUpdatedAtRef.current = next.updatedAt;
  }, []);

  const refresh = useCallback(async () => {
    if (!navigator.onLine) {
      setIsStale(true);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/rates', {cache: 'no-store'});
      if (!res.ok) throw new Error('Failed to fetch rates');
      const data = (await res.json()) as RatesSnapshot;
      applyRates(data, true);
    } catch {
      setIsStale(true);
      setLoading(false);
    }
  }, [applyRates]);

  useEffect(() => {
    if (!isOnline) {
      setIsStale(true);
      setStreamConnected(false);
      return;
    }

    let cancelled = false;
    void refresh();

    const eventSource = new EventSource('/api/rates/stream');

    const handleRatesEvent = (event: MessageEvent<string>) => {
      if (cancelled) return;
      try {
        const data = JSON.parse(event.data) as RatesSnapshot;
        applyRates(data, true);
        setStreamConnected(true);
      } catch {
        // Ignore malformed SSE payload
      }
    };

    eventSource.addEventListener('rates', handleRatesEvent as EventListener);
    eventSource.onopen = () => {
      if (!cancelled) {
        setStreamConnected(true);
        setIsStale(false);
      }
    };
    eventSource.onerror = () => {
      if (!cancelled) {
        setStreamConnected(false);
        if (!navigator.onLine) {
          setIsStale(true);
        }
      }
    };

    return () => {
      cancelled = true;
      eventSource.removeEventListener('rates', handleRatesEvent as EventListener);
      eventSource.close();
    };
  }, [isOnline, applyRates, refresh]);

  return {
    rates,
    loading,
    isOnline,
    isStale: !isOnline || isStale,
    streamConnected,
    lastFlashKey,
    refresh,
  };
}
