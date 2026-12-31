import {useCallback, useEffect, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Shield,
} from 'lucide-react';
import {
  METALS,
  buildWhatsAppUrl,
  formatDateTime,
  formatINR,
  formatNumberIN,
  getMetalMeta,
  type BookingRecord,
  type BookingStatus,
  type RatesSnapshot,
} from '../types';
import {ShopLogo} from './ShopLogo';

interface AdminPanelProps {
  onBack: () => void;
  onRatesUpdated: () => void;
}

interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
  ownerEmail: string | null;
}

export function AdminPanel({onBack, onRatesUpdated}: AdminPanelProps) {
  const [token, setToken] = useState<string | null>(null);
  const [ownerEmail, setOwnerEmail] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login / Setup fields
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'rates' | 'bookings'>('rates');
  const [ratesDraft, setRatesDraft] = useState({
    gold24kBase: '',
    gold24kPurchase: '',
    gold22kBase: '',
    gold22kPurchase: '',
    silverBase: '',
    silverPurchase: '',
  });
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<string | null>(null);
  const [savingRates, setSavingRates] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/auth/status', {cache: 'no-store'});
        if (!res.ok) throw new Error('status failed');
        const data = (await res.json()) as AuthStatus;
        if (active) setAuthStatus(data);
      } catch {
        if (active) setAuthError('Could not connect to server.');
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchRatesIntoForm = useCallback(async () => {
    try {
      const res = await fetch('/api/rates', {cache: 'no-store'});
      if (!res.ok) return;
      const data = (await res.json()) as RatesSnapshot;
      setRatesDraft({
        gold24kBase: String(data.gold24k.base),
        gold24kPurchase: String(data.gold24k.purchase),
        gold22kBase: String(data.gold22k.base),
        gold22kPurchase: String(data.gold22k.purchase),
        silverBase: String(data.silver.base),
        silverPurchase: String(data.silver.purchase),
      });
      setRatesUpdatedAt(data.updatedAt);
    } catch {
      setPanelError('Unable to load current rates.');
    }
  }, []);

  const fetchBookings = useCallback(async (activeToken: string) => {
    setLoadingBookings(true);
    setPanelError(null);
    try {
      const res = await fetch('/api/admin/bookings', {
        headers: {Authorization: `Bearer ${activeToken}`},
        cache: 'no-store',
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok) throw new Error('bookings failed');
      const data = (await res.json()) as BookingRecord[];
      setBookings(data);
    } catch {
      setPanelError('Could not load bookings.');
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchRatesIntoForm();
      void fetchBookings(token);
    }
  }, [token, fetchRatesIntoForm, fetchBookings]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 8) {
      setAuthError('Choose a password with at least 8 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: emailInput.trim(), password: passwordInput}),
      });
      const data = (await res.json()) as {
        token?: string;
        ownerEmail?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setAuthStatus({configured: true, envManaged: false, ownerEmail: data.ownerEmail || null});
      setOwnerEmail(data.ownerEmail || emailInput.trim());
      setToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Network error during setup.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: emailInput.trim(), password: passwordInput}),
      });
      const data = (await res.json()) as {
        token?: string;
        ownerEmail?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setOwnerEmail(data.ownerEmail || emailInput.trim() || 'Owner');
      setToken(data.token);
      setPasswordInput('');
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPanelError(null);
    setSaveMessage(null);

    const payload = {
      gold24k: {
        base: Number(ratesDraft.gold24kBase),
        purchase: Number(ratesDraft.gold24kPurchase),
      },
      gold22k: {
        base: Number(ratesDraft.gold22kBase),
        purchase: Number(ratesDraft.gold22kPurchase),
      },
      silver: {
        base: Number(ratesDraft.silverBase),
        purchase: Number(ratesDraft.silverPurchase),
      },
    };

    const allValid = Object.values(payload).every(
      (r) => Number.isFinite(r.base) && r.base > 0 && Number.isFinite(r.purchase) && r.purchase > 0,
    );
    if (!allValid) {
      setPanelError('Enter valid positive INR values for all Base and Purchase rates.');
      return;
    }

    setSavingRates(true);
    try {
      const res = await fetch('/api/admin/rates', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const data = (await res.json()) as RatesSnapshot & {error?: string};
      if (!res.ok) {
        setPanelError(data.error || 'Failed to update rates.');
        return;
      }
      setRatesUpdatedAt(data.updatedAt);
      setSaveMessage('Live rates updated and pushed to all open customers.');
      onRatesUpdated();
    } catch {
      setPanelError('Network error while saving rates.');
    } finally {
      setSavingRates(false);
    }
  };

  const handleBookingStatus = async (id: string, status: BookingStatus) => {
    if (!token) return;
    setUpdatingBookingId(id);
    setPanelError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({status}),
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const updated = (await res.json()) as BookingRecord & {error?: string};
      if (!res.ok) {
        setPanelError(updated.error || 'Could not update booking status.');
        return;
      }
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch {
      setPanelError('Network error while updating booking status.');
    } finally {
      setUpdatingBookingId(null);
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
            {token && (
              <button
                type="button"
                onClick={() => {
                  setToken(null);
                  setBookings([]);
                  setSaveMessage(null);
                }}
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
        {checkingAuth ? (
          <div className="py-16 text-center text-sm text-[#6B587E]">Checking owner access...</div>
        ) : !token ? (
          /* SETUP / LOGIN CARD */
          <div className="mx-auto max-w-md rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2A0C46] text-[#E6CB78]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2A0C46]">
                  {authStatus?.configured ? 'Owner Sign In' : 'First-Run Owner Setup'}
                </h2>
                <p className="text-xs text-[#6B587E]">
                  {authStatus?.configured
                    ? 'Enter your owner credentials to manage rates and bookings.'
                    : 'Create your shop owner login to protect rates and customer bookings.'}
                </p>
              </div>
            </div>

            {authError && (
              <div className="mt-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
                {authError}
              </div>
            )}

            <form
              onSubmit={authStatus?.configured ? handleLogin : handleSetup}
              className="mt-6 space-y-4"
            >
              {!authStatus?.envManaged && (
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                  >
                    Owner Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required={!authStatus?.envManaged}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="owner@rajureshwar.com"
                    className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 text-base text-[#221431] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                >
                  {authStatus?.configured ? 'Password' : 'Create Password (min. 8 characters)'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter password"
                    className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 pr-12 text-base text-[#221431] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B587E] hover:bg-[#F0E8F7] hover:text-[#2A0C46] transition-colors focus-visible:outline-2 focus-visible:outline-[#2A0C46]"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {!authStatus?.configured && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter password"
                      className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 pr-12 text-base text-[#221431] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      aria-pressed={showConfirmPassword}
                      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B587E] hover:bg-[#F0E8F7] hover:text-[#2A0C46] transition-colors focus-visible:outline-2 focus-visible:outline-[#2A0C46]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#2A0C46] px-5 py-3 text-sm font-semibold text-[#FBF4DC] hover:bg-[#3B1460] disabled:opacity-60 transition"
              >
                {authBusy
                  ? 'Please wait...'
                  : authStatus?.configured
                  ? 'Sign In to Admin Panel'
                  : 'Create Owner Login'}
              </button>
            </form>
          </div>
        ) : (
          /* AUTHENTICATED DASHBOARD */
          <div className="space-y-6">
            {/* Summary strip */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-[#6B587E]">Signed in as {ownerEmail}</p>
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
                onClick={() => {
                  setActiveTab('bookings');
                  void fetchBookings(token);
                }}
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
                      Last updated: {formatDateTime(ratesUpdatedAt, 'en')}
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
                    Saving publishes rates immediately to every open customer screen without refresh.
                  </p>
                  <button
                    type="submit"
                    disabled={savingRates}
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#D8B44A] px-6 py-3 text-sm font-bold text-[#1A062B] hover:bg-[#E6CB78] disabled:opacity-60 transition"
                  >
                    <Save className="h-4 w-4" />
                    {savingRates ? 'Saving...' : 'Save & Publish Live Rates'}
                  </button>
                </div>
              </form>
            )}

            {/* BOOKINGS TAB */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F2EBD9] p-1">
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

                  <button
                    type="button"
                    onClick={() => void fetchBookings(token)}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8CBB0] bg-[#FCF9F2] px-3.5 text-xs font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingBookings ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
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
                              <span className="block text-xs text-[#6B587E]">Mobile (OTP Verified)</span>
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
