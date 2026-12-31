import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {
  METALS,
  buildWhatsAppUrl,
  formatDateTime,
  formatINR,
  formatNumberIN,
  getMetalMeta,
  getPerGramRate,
  type BookingRecord,
  type Language,
  type MetalKey,
  type RatesSnapshot,
} from '../types';

interface BookingModalProps {
  open: boolean;
  initialMetal: MetalKey;
  initialWeightGrams: number;
  rates: RatesSnapshot | null;
  lang: Language;
  copy: CopyDict;
  onClose: () => void;
}

const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;

export function BookingModal({
  open,
  initialMetal,
  initialWeightGrams,
  rates,
  lang,
  copy,
  onClose,
}: BookingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [metal, setMetal] = useState<MetalKey>(initialMetal);
  const [weightStr, setWeightStr] = useState<string>(String(initialWeightGrams));

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [verifiedMobile, setVerifiedMobile] = useState<string | null>(null);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setMetal(initialMetal);
      setWeightStr(
        initialWeightGrams > 0
          ? String(initialWeightGrams)
          : initialMetal === 'silver'
          ? '100'
          : '10',
      );
      setError(null);
      setSavedBooking(null);
      setOtpSent(false);
      setDemoOtp(null);
      setOtpInput('');
      setOtpToken(null);
      setVerifiedMobile(null);
    }
  }, [open, initialMetal, initialWeightGrams]);

  if (!open) return null;

  const meta = getMetalMeta(metal);
  const baseRate = rates ? rates[metal].base : 0;
  const perGram = baseRate > 0 ? getPerGramRate(baseRate, meta.unitGrams) : 0;
  const weightNum = Number(weightStr);
  const validWeight = Number.isFinite(weightNum) && weightNum > 0 ? weightNum : 0;
  const estimatedTotal = Math.round(validWeight * perGram);
  const isMobileVerified = Boolean(otpToken && verifiedMobile === mobile.trim());

  const handleContinueStep2 = () => {
    if (validWeight <= 0) {
      setError(copy.invalidWeight);
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSendOtp = async () => {
    const cleanMobile = mobile.trim();
    if (!INDIAN_MOBILE_RE.test(cleanMobile)) {
      setError(copy.invalidMobile);
      return;
    }
    setError(null);
    setSendingOtp(true);
    try {
      const res = await fetch('/api/bookings/send-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({mobile: cleanMobile}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        demoOtp?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not send OTP.');
        return;
      }
      setOtpSent(true);
      setDemoOtp(data.demoOtp ?? null);
      setOtpInput('');
      setOtpToken(null);
      setVerifiedMobile(null);
    } catch {
      setError('Network error while requesting OTP. Check your connection.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanMobile = mobile.trim();
    if (!/^\d{6}$/.test(otpInput.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setError(null);
    setVerifyingOtp(true);
    try {
      const res = await fetch('/api/bookings/verify-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({mobile: cleanMobile, otp: otpInput.trim()}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        otpToken?: string;
        error?: string;
      };
      if (!res.ok || !data.otpToken) {
        setError(data.error || 'OTP verification failed.');
        return;
      }
      setOtpToken(data.otpToken);
      setVerifiedMobile(cleanMobile);
    } catch {
      setError('Network error while verifying OTP.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmitBooking = async () => {
    if (fullName.trim().length < 2) {
      setError(copy.invalidName);
      return;
    }
    if (!INDIAN_MOBILE_RE.test(mobile.trim())) {
      setError(copy.invalidMobile);
      return;
    }
    if (address.trim().length < 5) {
      setError(copy.invalidAddress);
      return;
    }
    if (!isMobileVerified || !otpToken) {
      setError(copy.verifyMobileFirst);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          metal,
          weightGrams: validWeight,
          customerName: fullName.trim(),
          customerMobile: mobile.trim(),
          customerAddress: address.trim(),
          otpToken,
        }),
      });
      const data = (await res.json()) as BookingRecord & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Unable to save booking request.');
        return;
      }
      setSavedBooking(data);
      setStep(3);
    } catch {
      setError('Offline or server unavailable. Please call the shop directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildBookingWhatsAppText = (booking: BookingRecord): string => {
    const bMeta = getMetalMeta(booking.metal);
    return [
      `Namaskar Ashok Jade & Sons Rajureshwar Jewellers (अशोक जड़े & सन्स राजुरेश्वर ज्वैलर्स),`,
      `I have submitted a booking request:`,
      ``,
      `Booking ID: ${booking.bookingCode}`,
      `Metal: ${bMeta.nameEn} (${booking.purity})`,
      `Weight: ${formatNumberIN(booking.weightGrams, 3)} g`,
      `Base Rate at Booking: ${formatINR(booking.baseRateAtBooking)} (${bMeta.unitLabelEn})`,
      `Estimated Total: ${formatINR(booking.estimatedTotal)} (+ GST)`,
      `Time: ${formatDateTime(booking.createdAt, 'en')}`,
      ``,
      `Customer: ${booking.customerName}`,
      `Mobile: ${booking.customerMobile}`,
      `Address: ${booking.customerAddress}`,
      ``,
      `Note: Please call me to confirm this booking request.`,
    ].join('\n');
  };

  const presets = metal === 'silver' ? [50, 100, 250, 500, 1000] : [1, 2, 5, 10, 20];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A062B]/70 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={onClose}
    >
      <div
        className="sheet-enter flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#FCF9F2] text-[#221431] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#E5D9BE] sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5D9BE] px-6 py-4">
          <div>
            <h2
              id="booking-modal-title"
              className="font-display text-2xl font-bold leading-tight text-[#2A0C46]"
            >
              {copy.bookingTitle}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#6B587E]">
              {step === 1 && copy.bookingStep1}
              {step === 2 && copy.bookingStep2}
              {step === 3 && copy.bookingDone}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#4F207A] hover:bg-[#F0E8F7] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <>
              <p className="text-sm text-[#5A486C]">{copy.chooseMetalWeight}</p>

              <div className="grid grid-cols-3 gap-2">
                {METALS.map((m) => {
                  const active = m.key === metal;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => {
                        setMetal(m.key);
                        setWeightStr(m.key === 'silver' ? '100' : '10');
                      }}
                      className={`min-h-[54px] rounded-xl px-2 py-2.5 text-center transition ${
                        active
                          ? 'bg-[#2A0C46] text-[#FBF4DC] shadow-sm'
                          : 'border border-[#E5D9BE] bg-[#FAF6EE] text-[#2A0C46] hover:bg-[#F2EBD9]'
                      }`}
                    >
                      <span className="block text-sm font-semibold leading-tight">
                        {lang === 'mr' ? m.shortMr : m.shortEn}
                      </span>
                      <span
                        className={`mt-0.5 block text-xs tabular-nums ${
                          active ? 'text-[#E6CB78]' : 'text-[#6B587E]'
                        }`}
                      >
                        {m.purity}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="booking-weight"
                  className="mb-2 block text-xs font-semibold text-[#4F207A]"
                >
                  {copy.weightLabel}
                </label>
                <div className="relative">
                  <input
                    id="booking-weight"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.1"
                    value={weightStr}
                    onChange={(e) => setWeightStr(e.target.value)}
                    className="min-h-[54px] w-full rounded-2xl border border-[#D8CBB0] bg-white px-4 pr-14 text-2xl font-bold text-[#2A0C46] tabular-nums focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B587E]">
                    {copy.gramsUnit}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {presets.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setWeightStr(String(val))}
                      className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold tabular-nums transition ${
                        validWeight === val
                          ? 'bg-[#D8B44A] text-[#1A062B]'
                          : 'border border-[#E5D9BE] bg-[#FAF6EE] text-[#3B1460] hover:bg-[#F2EBD9]'
                      }`}
                    >
                      {val}
                      {copy.gramsUnit}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#2A0C46] p-5 text-[#FAF6EE]">
                <div className="flex items-baseline justify-between gap-2 text-xs text-[#E6CB78]">
                  <span>{copy.estimatedAmount}</span>
                  <span>{copy.ratePlusGst}</span>
                </div>
                <div className="mt-1 font-display text-4xl font-bold text-white tabular-nums">
                  {formatINR(estimatedTotal)}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6CB78]/20 pt-3 text-xs text-[#E5D9BE]/85 tabular-nums">
                  <span>
                    {copy.liveBaseRateLabel}: {formatINR(baseRate)} (
                    {lang === 'mr' ? meta.unitLabelMr : meta.unitLabelEn})
                  </span>
                  <span>
                    {formatINR(perGram, 2)} / {copy.gramsUnit}
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#6B587E]">{copy.bookingDisclaimer}</p>
            </>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <>
              <div className="flex items-center justify-between rounded-xl bg-[#F2EBD9] px-4 py-3 text-sm">
                <span className="font-semibold text-[#2A0C46]">
                  {lang === 'mr' ? meta.nameMr : meta.nameEn} · {formatNumberIN(validWeight, 3)}{' '}
                  {copy.gramsUnit}
                </span>
                <span className="font-bold text-[#2A0C46] tabular-nums">
                  {formatINR(estimatedTotal)}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                  >
                    {copy.fullName}
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={copy.fullNamePlaceholder}
                    className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white px-4 text-base text-[#221431] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-mobile"
                    className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                  >
                    {copy.mobileNumber}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B587E]">
                        +91
                      </span>
                      <input
                        id="booking-mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setMobile(digits);
                          if (digits !== verifiedMobile) {
                            setOtpToken(null);
                            setVerifiedMobile(null);
                          }
                        }}
                        placeholder={copy.mobilePlaceholder}
                        className="min-h-[48px] w-full rounded-xl border border-[#D8CBB0] bg-white pl-12 pr-3 text-base font-medium text-[#221431] tabular-nums focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                      />
                    </div>
                    {!isMobileVerified && (
                      <button
                        type="button"
                        disabled={sendingOtp}
                        onClick={handleSendOtp}
                        className="min-h-[48px] shrink-0 rounded-xl bg-[#2A0C46] px-4 text-xs font-semibold text-[#FBF4DC] hover:bg-[#3B1460] disabled:opacity-60 transition whitespace-nowrap"
                      >
                        {sendingOtp
                          ? copy.sendingOtp
                          : otpSent
                          ? copy.otpResend
                          : copy.sendOtp}
                      </button>
                    )}
                  </div>

                  {isMobileVerified && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                      <ShieldCheck className="h-4 w-4" />
                      {copy.otpVerified}
                    </p>
                  )}

                  {otpSent && !isMobileVerified && (
                    <div className="mt-3 space-y-2.5 rounded-2xl border border-[#D8B44A]/60 bg-[#FBF4DC] p-3.5">
                      {demoOtp && (
                        <p className="text-xs leading-relaxed text-[#4F207A]">
                          <strong className="text-[#2A0C46]">{copy.smsNoticeTitle}:</strong>{' '}
                          {copy.smsNoticeBody}{' '}
                          <span className="font-mono text-sm font-bold tracking-widest text-[#2A0C46]">
                            {demoOtp}
                          </span>
                        </p>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) =>
                            setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder={copy.otpPlaceholder}
                          aria-label={copy.otpLabel}
                          className="min-h-[46px] flex-1 rounded-xl border border-[#D8CBB0] bg-white px-3 text-center text-base font-bold tracking-widest text-[#2A0C46] tabular-nums focus:border-[#2A0C46] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={verifyingOtp}
                          onClick={handleVerifyOtp}
                          className="min-h-[46px] shrink-0 rounded-xl bg-[#C69A28] px-4 text-xs font-bold text-[#1A062B] hover:bg-[#D8B44A] disabled:opacity-60 transition whitespace-nowrap"
                        >
                          {verifyingOtp ? copy.verifyingOtp : copy.verifyOtp}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-address"
                    className="mb-1.5 block text-xs font-semibold text-[#4F207A]"
                  >
                    {copy.address}
                  </label>
                  <textarea
                    id="booking-address"
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={copy.addressPlaceholder}
                    className="w-full rounded-xl border border-[#D8CBB0] bg-white px-4 py-3 text-base text-[#221431] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#F0E8F7] px-4 py-3 text-xs leading-relaxed text-[#2A0C46]">
                {copy.bookingDisclaimer}
              </div>
            </>
          )}

          {/* STEP 3: SUCCESS */}
          {step === 3 && savedBooking && (
            <div className="space-y-5">
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF4DC] text-[#9E7416] ring-1 ring-[#D8B44A]/60">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-3 font-display text-3xl font-bold text-[#2A0C46]">
                  {copy.requestReceivedTitle}
                </h3>
                <p className="mt-1 text-sm text-[#5A486C]">{copy.requestReceivedBody}</p>
              </div>

              <div className="rounded-2xl border border-[#E5D9BE] bg-white p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2 border-b border-[#F2EBD9] pb-3">
                  <span className="text-[#6B587E]">{copy.bookingIdLabel}</span>
                  <span className="text-base font-bold text-[#2A0C46] tabular-nums">
                    {savedBooking.bookingCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B587E]">{copy.selectMetal}</span>
                  <span className="font-semibold text-[#221431]">
                    {lang === 'mr'
                      ? getMetalMeta(savedBooking.metal).nameMr
                      : getMetalMeta(savedBooking.metal).nameEn}{' '}
                    ({savedBooking.purity})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B587E]">{copy.weightLabel}</span>
                  <span className="font-semibold text-[#221431] tabular-nums">
                    {formatNumberIN(savedBooking.weightGrams, 3)} {copy.gramsUnit}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B587E]">{copy.rateAtBooking}</span>
                  <span className="font-semibold text-[#221431] tabular-nums">
                    {formatINR(savedBooking.baseRateAtBooking)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B587E]">{copy.estimatedAmount}</span>
                  <span className="text-base font-bold text-[#2A0C46] tabular-nums">
                    {formatINR(savedBooking.estimatedTotal)} ({copy.ratePlusGst})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#F2EBD9] pt-3">
                  <span className="text-[#6B587E]">{copy.timeAtBooking}</span>
                  <span className="font-medium text-[#221431] tabular-nums text-right">
                    {formatDateTime(savedBooking.createdAt, lang)}
                  </span>
                </div>
              </div>

              <p className="rounded-xl bg-[#FBF4DC] px-4 py-3 text-xs font-medium leading-relaxed text-[#5C4107]">
                {copy.bookingDisclaimer}
              </p>

              <a
                href={buildWhatsAppUrl(buildBookingWhatsAppText(savedBooking))}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#166534] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#15803D] transition"
              >
                <MessageCircle className="h-5 w-5" />
                {copy.sendOnWhatsApp}
              </a>
            </div>
          )}
        </div>

        {/* Sticky action footer inside sheet */}
        <div className="border-t border-[#E5D9BE] bg-[#FCF9F2] px-6 py-4 pb-safe">
          {step === 1 && (
            <button
              type="button"
              disabled={validWeight <= 0 || baseRate <= 0}
              onClick={handleContinueStep2}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#2A0C46] px-5 py-3 text-sm font-semibold text-[#FBF4DC] hover:bg-[#3B1460] disabled:opacity-50 transition"
            >
              <span>{copy.continueStep2}</span>
              <ArrowRight className="h-4 w-4 text-[#E6CB78]" />
            </button>
          )}
          {step === 2 && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(1);
                }}
                className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CBB0] px-4 text-sm font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
              >
                <ArrowLeft className="h-4 w-4" />
                {copy.backToStep1}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitBooking}
                className="flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-[#D8B44A] px-5 text-sm font-bold text-[#1A062B] hover:bg-[#E6CB78] disabled:opacity-60 transition"
              >
                {submitting ? copy.submittingBooking : copy.submitBooking}
              </button>
            </div>
          )}
          {step === 3 && (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#D8CBB0] text-sm font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
            >
              {copy.doneButton}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
