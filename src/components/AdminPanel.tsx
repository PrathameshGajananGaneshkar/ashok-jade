import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Check,
  LogOut,
  MessageCircle,
  Phone,
  Save,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DEFAULT_RATES,
  METALS,
  buildWhatsAppUrl,
  formatDateTime,
  formatINR,
  formatNumberIN,
  getMetalMeta,
  type BookingRecord,
  type BookingStatus,
} from '../types';
import {ShopLogo} from './ShopLogo';

interface AdminPanelProps {
  onBack: () => void;
  onRatesUpdated: () => void;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function AdminPanel({onBack, onRatesUpdated}: AdminPanelProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'rates' | 'bookings'>('rates');
  const [ratesDraft, setRatesDraft] = useState({
    gold24kBase: String(DEFAULT_RATES.gold24k.base),
    gold24kPurchase: String(DEFAULT_RATES.gold24k.purchase),
    gold22kBase: String(DEFAULT_RATES.gold22k.base),
    gold22kPurchase: String(DEFAULT_RATES.gold22k.purchase),
    silverBase: String(DEFAULT_RATES.silver.base),
    silverPurchase: String(DEFAULT_RATES.silver.purchase),
  });
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<string | null>(null);
  const [savingRates, setSavingRates] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingBookingId, setDeletingBookingId] = useState<string | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Verify admin role server-side against Firestore rules so the owner email is never exposed in client code
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    let active = true;
    setCheckingAdmin(true);
    setAuthError(null);
    (async () => {
      try {
        await getDocs(query(collection(db, 'bookings'), limit(1)));
        if (!active) return;
        setIsAdmin(true);
      } catch {
        if (!active) return;
        setIsAdmin(false);
        setAuthError(
          'Access denied. Please sign in with the authorized shop owner Google account.',
        );
      } finally {
        if (active) setCheckingAdmin(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Load current rates once signed in as admin
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    const path = 'rates/live';
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'rates', 'live'));
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          const g24 = (d.gold24k ?? DEFAULT_RATES.gold24k) as {base: number; purchase: number};
          const g22 = (d.gold22k ?? DEFAULT_RATES.gold22k) as {base: number; purchase: number};
          const sil = (d.silver ?? DEFAULT_RATES.silver) as {base: number; purchase: number};
          setRatesDraft({
            gold24kBase: String(g24.base),
            gold24kPurchase: String(g24.purchase),
            gold22kBase: String(g22.base),
            gold22kPurchase: String(g22.purchase),
            silverBase: String(sil.base),
            silverPurchase: String(sil.purchase),
          });
          setRatesUpdatedAt(toIsoString(d.updatedAt));
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          if (active) setPanelError('Could not load current live rates.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [authReady, isAdmin]);

  // Live bookings listener strictly gated on authReady && isAdmin
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setBookings([]);
      return;
    }
    setLoadingBookings(true);
    const path = 'bookings';
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: BookingRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            bookingCode: String(d.bookingCode ?? ''),
            metal: (d.metal ?? 'gold22k') as BookingRecord['metal'],
            purity: String(d.purity ?? ''),
            unitGrams: Number(d.unitGrams ?? 10),
            weightGrams: Number(d.weightGrams ?? 0),
            baseRateAtBooking: Number(d.baseRateAtBooking ?? 0),
            perGramRate: Number(d.perGramRate ?? 0),
            estimatedTotal: Number(d.estimatedTotal ?? 0),
            customerName: String(d.customerName ?? ''),
            customerMobile: String(d.customerMobile ?? ''),
            customerAddress: String(d.customerAddress ?? ''),
            phoneVerified: Boolean(d.phoneVerified),
            status: (d.status ?? 'Pending') as BookingStatus,
            notes: typeof d.notes === 'string' ? d.notes : undefined,
            createdAt: toIsoString(d.createdAt),
            updatedAt: toIsoString(d.updatedAt),
          };
        });
        setBookings(rows);
        setLoadingBookings(false);
      },
      (err) => {
        setLoadingBookings(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          setPanelError('Permission denied or unable to load bookings.');
        }
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setSaveMessage(null);
    setPanelError(null);
    setAuthError(null);
    await signOut(auth);
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !user) return;
    setPanelError(null);
    setSaveMessage(null);

    const payload = {
      gold24k: {
        base: Math.round(Number(ratesDraft.gold24kBase)),
        purchase: Math.round(Number(ratesDraft.gold24kPurchase)),
      },
      gold22k: {
        base: Math.round(Number(ratesDraft.gold22kBase)),
        purchase: Math.round(Number(ratesDraft.gold22kPurchase)),
      },
      silver: {
        base: Math.round(Number(ratesDraft.silverBase)),
        purchase: Math.round(Number(ratesDraft.silverPurchase)),
      },
    };

    const allValid = Object.values(payload).every(
      (r) =>
        Number.isFinite(r.base) &&
        r.base > 0 &&
        r.base <= 10_000_000 &&
        Number.isFinite(r.purchase) &&
        r.purchase > 0 &&
        r.purchase <= 10_000_000,
    );
    if (!allValid) {
      setPanelError('Enter valid positive INR values for all Base and Purchase rates.');
      return;
    }

    setSavingRates(true);
    const path = 'rates/live';
    try {
      await setDoc(doc(db, 'rates', 'live'), {
        ...payload,
        updatedAt: serverTimestamp(),
        updatedBy: user.email || 'Owner',
      });
      setRatesUpdatedAt(new Date().toISOString());
      setSaveMessage('Live rates published! Every open phone updated automatically.');
      onRatesUpdated();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        setPanelError('Failed to save rates. Please verify you are signed in as the shop owner.');
      }
    } finally {
      setSavingRates(false);
    }
  };

  const handleBookingStatus = async (id: string, status: BookingStatus) => {
    if (!isAdmin) return;
    setUpdatingBookingId(id);
    setPanelError(null);
    const path = `bookings/${id}`;
    try {
      await updateDoc(doc(db, 'bookings', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setPanelError('Could not update booking status.');
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!isAdmin) return;
    setDeletingBookingId(id);
    setPanelError(null);
    const path = `bookings/${id}`;
    try {
      await deleteDoc(doc(db, 'bookings', id));
      setConfirmDeleteId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        setPanelError('Could not delete booking order.');
      }
    } finally {
      setDeletingBookingId(null);
    }
  };

  const filteredBookings =
    statusFilter === 'All'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const confirmedCount = bookings.filter((b) => b.status === 'Confirmed').length;

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#221431]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6CB78]/25 bg-[#2A0C46] text-[#FAF6EE]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <ShopLogo size="sm" />
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold leading-none text-white truncate">
                Owner Admin
              </h1>
              <p className="mt-0.5 text-xs text-[#E6CB78] truncate">
                अशोक जड़े &amp; सन्स राजुरेश्वर ज्वैलर्स
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#3B1460] px-3.5 text-xs font-semibold text-[#FBF4DC] hover:bg-[#4F207A] transition whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E6CB78]/35 px-3 text-xs font-semibold text-[#E6CB78] hover:bg-[#3B1460] transition whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {!authReady || checkingAdmin ? (
          <div className="py-16 text-center text-sm text-[#6B587E]">Checking owner access...</div>
        ) : !isAdmin ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-6 shadow-sm sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2A0C46] text-[#E6CB78]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2A0C46]">
                  Owner Sign In
                </h2>
                <p className="text-xs text-[#6B587E]">
                  Sign in with the authorized shop owner Google account to manage live rates and bookings.
                </p>
              </div>
            </div>

            {authError && (
              <div className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#2A0C46] px-5 py-3 text-sm font-semibold text-[#FBF4DC] hover:bg-[#3B1460] disabled:opacity-60 transition"
            >
              <span>{authBusy ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
            </button>

            <p className="text-xs leading-relaxed text-[#6B587E]">
              Protected by Firebase Authentication &amp; Firestore security rules. Only the verified owner can update rates or view customer bookings.
            </p>
          </div>
        ) : (
          /* AUTHENTICATED DASHBOARD */
          <div className="space-y-6">
            {/* Summary strip */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-[#6B587E]">
                  Signed in as {user?.email}
                </p>
                <h2 className="font-display text-3xl font-bold text-[#2A0C46]">
                  Live Shop Dashboard
                </h2>
              </div>

              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="block text-xs text-[#6B587E]">Pending Requests</span>
                  <span className="text-xl font-bold text-[#9E7416] tabular-nums">
                    {pendingCount}
                  </span>
                </div>
                <div className="h-8 w-px bg-[#E5D9BE]" />
                <div>
                  <span className="block text-xs text-[#6B587E]">Confirmed</span>
                  <span className="text-xl font-bold text-[#166534] tabular-nums">
                    {confirmedCount}
                  </span>
                </div>
                <div className="h-8 w-px bg-[#E5D9BE]" />
                <div>
                  <span className="block text-xs text-[#6B587E]">Total Bookings</span>
                  <span className="text-xl font-bold text-[#2A0C46] tabular-nums">
                    {bookings.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="inline-grid grid-cols-2 gap-1 rounded-xl bg-[#F2EBD9] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('rates')}
                className={`min-h-[44px] rounded-lg px-5 py-2 text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'rates'
                    ? 'bg-[#2A0C46] text-[#FBF4DC] shadow-xs'
                    : 'text-[#4A3A5B] hover:text-[#2A0C46]'
                }`}
              >
                Update Live Rates
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className={`min-h-[44px] rounded-lg px-5 py-2 text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'bookings'
                    ? 'bg-[#2A0C46] text-[#FBF4DC] shadow-xs'
                    : 'text-[#4A3A5B] hover:text-[#2A0C46]'
                }`}
              >
                Bookings ({bookings.length})
              </button>
            </div>

            {panelError && (
              <div className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
                {panelError}
              </div>
            )}

            {saveMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-[#166534]/25 bg-[#F0FDF4] px-4 py-3 text-sm font-medium text-[#166534]">
                <Check className="h-4 w-4 shrink-0" />
                {saveMessage}
              </div>
            )}

            {/* RATES TAB */}
            {activeTab === 'rates' && (
              <form
                onSubmit={handleSaveRates}
                className="rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-5 shadow-sm sm:p-8 space-y-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5D9BE] pb-4">
                  <h3 className="font-display text-2xl font-bold text-[#2A0C46]">
                    Bullion Rates (Rate + GST)
                  </h3>
                  {ratesUpdatedAt && (
                    <span className="text-xs text-[#6B587E] tabular-nums">
                      Last published: {formatDateTime(ratesUpdatedAt, 'en')}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {METALS.map((m) => {
                    const baseField =
                      m.key === 'gold24k'
                        ? 'gold24kBase'
                        : m.key === 'gold22k'
                        ? 'gold22kBase'
                        : 'silverBase';
                    const purchaseField =
                      m.key === 'gold24k'
                        ? 'gold24kPurchase'
                        : m.key === 'gold22k'
                        ? 'gold22kPurchase'
                        : 'silverPurchase';

                    return (
                      <div key={m.key} className="space-y-4">
                        <div className="border-b border-[#E5D9BE] pb-2">
                          <p className="font-display text-xl font-bold text-[#2A0C46]">
                            {m.nameEn}
                          </p>
                          <p className="text-xs text-[#6B587E]">
                            {m.purity} · {m.unitLabelEn}
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor={baseField}
                            className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                          >
                            Base Rate (Selling, INR)
                          </label>
                          <input
                            id={baseField}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            required
                            value={ratesDraft[baseField]}
                            onChange={(e) =>
                              setRatesDraft((prev) => ({...prev, [baseField]: e.target.value}))
                            }
                            className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 text-lg font-bold text-[#2A0C46] tabular-nums focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={purchaseField}
                            className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                          >
                            Purchase Rate (Buying, INR)
                          </label>
                          <input
                            id={purchaseField}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            required
                            value={ratesDraft[purchaseField]}
                            onChange={(e) =>
                              setRatesDraft((prev) => ({
                                ...prev,
                                [purchaseField]: e.target.value,
                              }))
                            }
                            className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 text-lg font-bold text-[#2A0C46] tabular-nums focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5D9BE] pt-5">
                  <p className="text-xs text-[#6B587E]">
                    Saving publishes rates immediately to every open customer phone via Firebase real-time sync.
                  </p>
                  <button
                    type="submit"
                    disabled={savingRates}
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#D8B44A] px-6 py-3 text-sm font-bold text-[#1A062B] hover:bg-[#E6CB78] disabled:opacity-60 transition"
                  >
                    <Save className="h-4 w-4" />
                    {savingRates ? 'Publishing...' : 'Save & Publish Live Rates'}
                  </button>
                </div>
              </form>
            )}

            {/* BOOKINGS TAB */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F2EBD9] p-1 w-fit">
                  {(['All', 'Pending', 'Confirmed', 'Cancelled'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                        statusFilter === status
                          ? 'bg-[#FCF9F2] text-[#2A0C46] shadow-xs'
                          : 'text-[#5A486C] hover:text-[#2A0C46]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {loadingBookings && bookings.length === 0 ? (
                  <div className="rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-10 text-center text-sm text-[#6B587E]">
                    Loading booking requests...
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-10 text-center text-sm text-[#6B587E]">
                    No booking requests in this view yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((booking) => {
                      const bMeta = getMetalMeta(booking.metal);
                      const isUpdating = updatingBookingId === booking.id;
                      const statusColor =
                        booking.status === 'Confirmed'
                          ? 'text-[#166534]'
                          : booking.status === 'Cancelled'
                          ? 'text-[#991B1B]'
                          : 'text-[#9E7416]';

                      return (
                        <article
                          key={booking.id}
                          className="rounded-2xl border border-[#E5D9BE] bg-[#FCF9F2] p-5 shadow-xs space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F2EBD9] pb-3">
                            <div>
                              <p className="text-xs font-medium text-[#6B587E] tabular-nums">
                                {booking.bookingCode}
                                <span className="mx-1.5" aria-hidden="true">
                                  ·
                                </span>
                                {formatDateTime(booking.createdAt, 'en')}
                                <span className="mx-1.5" aria-hidden="true">
                                  ·
                                </span>
                                <span className={`font-semibold ${statusColor}`}>
                                  {booking.status}
                                </span>
                              </p>
                              <h4 className="mt-1 text-lg font-bold text-[#2A0C46]">
                                {booking.customerName}
                              </h4>
                            </div>

                            <div className="text-left sm:text-right">
                              <p className="text-lg font-bold text-[#2A0C46] tabular-nums">
                                {formatINR(booking.estimatedTotal)}
                              </p>
                              <p className="text-xs text-[#6B587E] tabular-nums">
                                {bMeta.nameEn} ({booking.purity}) ·{' '}
                                {formatNumberIN(booking.weightGrams, 3)}g
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                            <div>
                              <span className="block text-xs text-[#6B587E]">Mobile</span>
                              <span className="font-semibold text-[#221431] tabular-nums">
                                +91 {booking.customerMobile}
                              </span>
                            </div>
                            <div>
                              <span className="block text-xs text-[#6B587E]">Rate at Booking</span>
                              <span className="font-semibold text-[#221431] tabular-nums">
                                {formatINR(booking.baseRateAtBooking)} ({bMeta.unitLabelEn})
                              </span>
                            </div>
                            <div>
                              <span className="block text-xs text-[#6B587E]">Address</span>
                              <span className="text-[#221431]">{booking.customerAddress}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2EBD9] pt-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`tel:${booking.customerMobile}`}
                                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D8CBB0] bg-white px-3 text-xs font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                Call
                              </a>
                              <a
                                href={buildWhatsAppUrl(
                                  `Namaskar ${booking.customerName}, regarding your booking request ${booking.bookingCode} (${bMeta.nameEn}, ${booking.weightGrams}g, est. ${formatINR(booking.estimatedTotal)}) at Ashok Jade & Sons Rajureshwar Jewellers.`,
                                ).replace('917057540836', `91${booking.customerMobile}`)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#166534]/30 bg-[#F0FDF4] px-3 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7] transition"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                WhatsApp Customer
                              </a>

                              {confirmDeleteId === booking.id ? (
                                <div className="flex items-center gap-1.5 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-2 py-1">
                                  <button
                                    type="button"
                                    disabled={deletingBookingId === booking.id}
                                    onClick={() => void handleDeleteBooking(booking.id)}
                                    className="min-h-[32px] rounded-md bg-[#B91C1C] px-2.5 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60 transition whitespace-nowrap"
                                  >
                                    {deletingBookingId === booking.id ? 'Deleting...' : 'Confirm Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingBookingId === booking.id}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[32px] rounded-md px-2 text-xs font-semibold text-[#4A3A5B] hover:bg-white transition whitespace-nowrap"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(booking.id)}
                                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#B91C1C]/30 bg-white px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1 rounded-xl bg-[#F2EBD9] p-1">
                              {(['Pending', 'Confirmed', 'Cancelled'] as const).map((nextStatus) => {
                                const active = booking.status === nextStatus;
                                return (
                                  <button
                                    key={nextStatus}
                                    type="button"
                                    disabled={isUpdating || active}
                                    onClick={() => void handleBookingStatus(booking.id, nextStatus)}
                                    className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap disabled:cursor-default ${
                                      active
                                        ? nextStatus === 'Confirmed'
                                          ? 'bg-[#166534] text-white'
                                          : nextStatus === 'Cancelled'
                                          ? 'bg-[#991B1B] text-white'
                                          : 'bg-[#C69A28] text-[#1A062B]'
                                        : 'text-[#4A3A5B] hover:bg-[#FCF9F2] hover:text-[#2A0C46]'
                                    }`}
                                  >
                                    {nextStatus}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
