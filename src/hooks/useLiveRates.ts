import {useCallback, useEffect, useRef, useState} from 'react';
import {Timestamp, doc, getDoc, onSnapshot} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {DEFAULT_RATES, type RatesSnapshot} from '../types';

const CACHE_KEY = 'rajureshwar_cached_rates_v2';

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

function parseFirestoreRates(data: Record<string, unknown>): RatesSnapshot {
  const updatedAtRaw = data.updatedAt;
  let updatedAtIso = new Date().toISOString();
  if (updatedAtRaw instanceof Timestamp) {
    updatedAtIso = updatedAtRaw.toDate().toISOString();
  } else if (typeof updatedAtRaw === 'string') {
    updatedAtIso = updatedAtRaw;
  }

  const g24 = (data.gold24k ?? DEFAULT_RATES.gold24k) as {base: number; purchase: number};
  const g22 = (data.gold22k ?? DEFAULT_RATES.gold22k) as {base: number; purchase: number};
  const sil = (data.silver ?? DEFAULT_RATES.silver) as {base: number; purchase: number};

  return {
    gold24k: {base: Number(g24.base), purchase: Number(g24.purchase)},
    gold22k: {base: Number(g22.base), purchase: Number(g22.purchase)},
    silver: {base: Number(sil.base), purchase: Number(sil.purchase)},
    updatedAt: updatedAtIso,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : 'Ashok Jade & Sons',
    isDefault: false,
  };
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
  const [rates, setRates] = useState<RatesSnapshot>(() => {
    if (typeof window !== 'undefined') {
      return readCachedRates() ?? DEFAULT_RATES;
    }
    return DEFAULT_RATES;
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [isStale, setIsStale] = useState<boolean>(!isOnline);
  const [lastFlashKey, setLastFlashKey] = useState<number>(0);
  const prevUpdatedAtRef = useRef<string | null>(rates.updatedAt);

  const applyRates = useCallback((next: RatesSnapshot, fromLive: boolean) => {
    setRates(next);
    if (!next.isDefault) {
      writeCachedRates(next);
    }
    setLoading(false);
    if (fromLive) {
      setIsStale(false);
    }
    if (
      prevUpdatedAtRef.current &&
      prevUpdatedAtRef.current !== next.updatedAt &&
      !next.isDefault
    ) {
      setLastFlashKey((k) => k + 1);
    }
    prevUpdatedAtRef.current = next.updatedAt;
  }, []);

  const refresh = useCallback(async () => {
    if (!navigator.onLine) {
      setIsStale(true);
      return;
    }
    setLoading(true);
    const path = 'rates/live';
    try {
      const snap = await getDoc(doc(db, 'rates', 'live'));
      if (snap.exists()) {
        applyRates(parseFirestoreRates(snap.data() as Record<string, unknown>), true);
      } else {
        setIsStale(false);
        setLoading(false);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission')) {
        handleFirestoreError(error, OperationType.GET, path);
      }
      setIsStale(true);
      setLoading(false);
    }
  }, [applyRates]);

  useEffect(() => {
    if (!isOnline) {
      setIsStale(true);
      return;
    }

    const path = 'rates/live';
    const unsubscribe = onSnapshot(
      doc(db, 'rates', 'live'),
      (snap) => {
        if (snap.exists()) {
          applyRates(parseFirestoreRates(snap.data() as Record<string, unknown>), true);
        } else {
          // Brand-new Firestore database before owner publishes first live rate
          setIsStale(false);
          setLoading(false);
        }
      },
      (error) => {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('permission')) {
          try {
            handleFirestoreError(error, OperationType.GET, path);
          } catch {
            // Surface warning banner gracefully without breaking customer view
          }
        }
        setIsStale(true);
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [isOnline, applyRates]);

  return {
    rates,
    loading,
    isOnline,
    isStale: !isOnline || isStale,
    lastFlashKey,
    refresh,
  };
}
