import {useEffect, useState} from 'react';
import {
  Calculator,
  Clock,
  Download,
  Home,
  RefreshCw,
  ShoppingBag,
  WifiOff,
} from 'lucide-react';
import {AdminPanel} from './components/AdminPanel';
import {BookingModal} from './components/BookingModal';
import {CalculatorView} from './components/CalculatorView';
import {InstallGuideModal} from './components/InstallGuideModal';
import {RateCards} from './components/RateCards';
import {ShopFooter} from './components/ShopFooter';
import {ShopLogo} from './components/ShopLogo';
import {useLiveRates} from './hooks/useLiveRates';
import {usePWAInstall} from './hooks/usePWAInstall';
import {getCopy} from './i18n';
import {
  SHOP_INFO,
  formatDateTime,
  type Language,
  type MetalKey,
} from './types';

function readInitialRoute(): 'home' | 'admin' {
  if (typeof window === 'undefined') return 'home';
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'home';
}

function readInitialLang(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('rajureshwar_lang');
    return saved === 'mr' ? 'mr' : 'en';
  } catch {
    return 'en';
  }
}

export default function App() {
  const [route, setRoute] = useState<'home' | 'admin'>(readInitialRoute);
  const [lang, setLang] = useState<Language>(readInitialLang);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingMetal, setBookingMetal] = useState<MetalKey>('gold22k');
  const [bookingWeight, setBookingWeight] = useState<number>(10);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  const {rates, loading, isOnline, isStale, lastFlashKey, refresh} = useLiveRates();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setInstallGuideOpen(true);
  };

  const copy = getCopy(lang);

  useEffect(() => {
    try {
      window.localStorage.setItem('rajureshwar_lang', lang);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.lang = lang === 'mr' ? 'mr' : 'en';
  }, [lang]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (next: 'home' | 'admin') => {
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openBooking = (metal: MetalKey = 'gold22k', weightGrams?: number) => {
    setBookingMetal(metal);
    setBookingWeight(weightGrams ?? (metal === 'silver' ? 100 : 10));
    setBookingOpen(true);
  };

  const scrollToCalculator = () => {
    const el = document.getElementById('calculator');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  if (route === 'admin') {
    return (
      <AdminPanel
        onBack={() => navigateTo('home')}
        onRatesUpdated={() => void refresh()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#221431]">
      {/* Compact Sticky Top Bar (< 60px on mobile so sticky total stays <= 15%) */}
      <header className="sticky top-0 z-30 border-b border-[#E6CB78]/20 bg-[#2A0C46]/95 backdrop-blur-md text-[#FAF6EE] pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 min-w-0 shrink focus-visible:outline-2 focus-visible:outline-[#E6CB78] rounded-full"
          >
            <ShopLogo size="sm" />
            <span className="font-display text-sm font-bold leading-tight tracking-tight text-white whitespace-nowrap truncate max-w-[215px] sm:max-w-none sm:text-base lg:text-lg">
              {SHOP_INFO.nameMr}
            </span>
          </a>

          {/* Desktop single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#E5D9BE]">
            <a
              href="#rates"
              className="hover:text-[#E6CB78] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navHome}
            </a>
            <a
              href="#calculator"
              className="hover:text-[#E6CB78] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navCalculator}
            </a>
            <button
              type="button"
              onClick={() => openBooking('gold22k', 10)}
              className="hover:text-[#E6CB78] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.bookGold}
            </button>
          </nav>

          {/* Right action: clean Marathi / English switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-lg bg-[#3B1460] p-0.5 ring-1 ring-[#E6CB78]/30"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#D8B44A] text-[#1A062B]'
                    : 'text-[#E5D9BE] hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'mr'
                    ? 'bg-[#D8B44A] text-[#1A062B]'
                    : 'text-[#E5D9BE] hover:text-white'
                }`}
              >
                मराठी
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Offline / Old Rate Warning Banner (inline flow, never bloats sticky height) */}
      {(isStale || !isOnline) && (
        <div
          role="alert"
          className="border-b border-[#B45309]/30 bg-[#FEF3C7] text-[#78350F]"
        >
          <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:items-center sm:px-6 lg:px-8">
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] sm:mt-0" />
            <div className="min-w-0 flex-1 text-xs sm:text-sm">
              <strong className="font-bold">{copy.oldRateWarningTitle}:</strong>{' '}
              <span>{copy.oldRateWarningBody}</span>
            </div>
            {isOnline && (
              <button
                type="button"
                onClick={() => void refresh()}
                className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-[#B45309] px-3 text-xs font-semibold text-white hover:bg-[#92400E] transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {copy.refreshRates}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Header Section */}
      <section
        id="top"
        className="relative overflow-hidden bg-[#2A0C46] text-[#FAF6EE]"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-12 lg:px-8 lg:py-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-medium text-[#E6CB78]">{copy.heroEyebrow}</p>

            <h1 className="mt-2.5 font-display text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              {lang === 'mr' ? SHOP_INFO.nameMr : SHOP_INFO.nameEn}
            </h1>

            <p className="mt-2 text-sm font-medium text-[#E5D9BE]/90">
              {lang === 'mr' ? SHOP_INFO.nameEn : SHOP_INFO.nameMr}
            </p>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#E5D9BE]/85 sm:text-base">
              {copy.heroSubtitle}
            </p>

            {/* Primary CTA Buttons (Book Gold & Calculator) */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openBooking('gold22k', 10)}
                className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#D8B44A] px-6 py-3 text-sm font-bold text-[#1A062B] shadow-md hover:bg-[#E6CB78] active:scale-[0.99] transition sm:flex-none whitespace-nowrap"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{copy.bookGold}</span>
              </button>

              <button
                type="button"
                onClick={scrollToCalculator}
                className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#3B1460] px-6 py-3 text-sm font-semibold text-[#FBF4DC] ring-1 ring-[#E6CB78]/40 hover:bg-[#4F207A] active:scale-[0.99] transition sm:flex-none whitespace-nowrap"
              >
                <Calculator className="h-4 w-4 text-[#E6CB78]" />
                <span>{copy.calculator}</span>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8B44A]/70 bg-[#2A0C46] px-6 py-3 text-sm font-semibold text-[#E6CB78] hover:bg-[#3B1460] active:scale-[0.99] transition sm:w-auto whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>{copy.installApp}</span>
                </button>
              )}
            </div>

            {/* Last Updated timestamp */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[#E5D9BE]/85">
              <Clock className="h-3.5 w-3.5 text-[#E6CB78]" />
              <span>{copy.lastUpdated}:</span>
              <span className="font-semibold text-white tabular-nums">
                {rates?.updatedAt ? formatDateTime(rates.updatedAt, lang) : '—'}
              </span>
              {isStale && (
                <span className="font-semibold text-[#FCD34D]">
                  · {lang === 'mr' ? 'जुना दर' : 'Old Rate'}
                </span>
              )}
            </div>
          </div>

          {/* Editorial Hero Visual */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="relative h-full min-h-[260px] overflow-hidden rounded-3xl ring-1 ring-[#E6CB78]/30 bg-[#3B1460]">
              {!heroImgFailed ? (
                <img
                  src={SHOP_INFO.heroImageUrl}
                  alt={SHOP_INFO.nameEn}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#3B1460] to-[#9E7416]">
                  <ShopLogo size="lg" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#2A0C46]/70 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-10 px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        {/* Live Rates Section */}
        <section id="rates" aria-labelledby="rates-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="rates-heading"
                className="font-display text-3xl font-bold leading-tight text-[#2A0C46] sm:text-4xl"
              >
                {copy.liveRatesHeading}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#6B587E]">
                {copy.ratePlusGst}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {copy.baseRate} ({copy.baseRateSub})
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {copy.purchaseRate} ({copy.purchaseRateSub})
              </p>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5D9BE] bg-[#FCF9F2] px-3.5 text-xs font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {copy.refreshRates}
            </button>
          </div>

          <RateCards
            rates={rates}
            loading={loading}
            lang={lang}
            copy={copy}
            flashKey={lastFlashKey}
            onBookMetal={(metalKey) => openBooking(metalKey)}
          />
        </section>

        {/* Live Calculator Section */}
        <CalculatorView
          rates={rates}
          lang={lang}
          copy={copy}
          onBookEstimate={(metalKey, weight) => openBooking(metalKey, weight)}
        />
      </main>

      {/* Footer */}
      <ShopFooter
        lang={lang}
        copy={copy}
        onOpenAdmin={() => navigateTo('admin')}
      />

      {/* Mobile Fixed Thumb-Zone Bottom Bar (<= 56px tall so header + nav stay under 15% of viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5D9BE] bg-[#FCF9F2]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-14 grid-cols-3 items-center">
          <a
            href="#rates"
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[#2A0C46] active:bg-[#F2EBD9]"
          >
            <Home className="h-5 w-5" />
            <span className="text-[11px] font-semibold leading-none">{copy.navHome}</span>
          </a>

          <button
            type="button"
            onClick={scrollToCalculator}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[#4A3A5B] hover:text-[#2A0C46] active:bg-[#F2EBD9]"
          >
            <Calculator className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none">{copy.navCalculator}</span>
          </button>

          <button
            type="button"
            onClick={() => openBooking('gold22k', 10)}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[#9E7416] hover:text-[#2A0C46] active:bg-[#F2EBD9]"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[11px] font-bold leading-none">{copy.navBook}</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <BookingModal
        open={bookingOpen}
        initialMetal={bookingMetal}
        initialWeightGrams={bookingWeight}
        rates={rates}
        lang={lang}
        copy={copy}
        onClose={() => setBookingOpen(false)}
      />

      <InstallGuideModal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        copy={copy}
        isIOS={isIOS}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onInstallPrompt={install}
      />
    </div>
  );
}
