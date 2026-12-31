import {useMemo, useState} from 'react';
import {ArrowRight, ArrowLeftRight} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {
  METALS,
  formatINR,
  formatNumberIN,
  getMetalMeta,
  getPerGramRate,
  type Language,
  type MetalKey,
  type RatesSnapshot,
} from '../types';

interface CalculatorViewProps {
  rates: RatesSnapshot | null;
  lang: Language;
  copy: CopyDict;
  onBookEstimate: (metal: MetalKey, weightGrams: number) => void;
}

const GOLD_PRESETS = [1, 2, 5, 8, 10, 20];
const SILVER_PRESETS = [50, 100, 250, 500, 1000];
const AMOUNT_PRESETS = [5000, 10000, 25000, 50000, 100000];

export function CalculatorView({
  rates,
  lang,
  copy,
  onBookEstimate,
}: CalculatorViewProps) {
  const [metalKey, setMetalKey] = useState<MetalKey>('gold22k');
  const [mode, setMode] = useState<'grams' | 'amount'>('grams');
  const [inputValue, setInputValue] = useState<string>('10');

  const meta = getMetalMeta(metalKey);
  const liveBaseRate = rates ? rates[metalKey].base : 0;
  const perGramRate = liveBaseRate > 0 ? getPerGramRate(liveBaseRate, meta.unitGrams) : 0;

  const parsedInput = useMemo(() => {
    const clean = inputValue.replace(/,/g, '').trim();
    const num = Number(clean);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [inputValue]);

  const computedAmount = useMemo(() => {
    if (mode === 'grams') return Math.round(parsedInput * perGramRate);
    return Math.round(parsedInput);
  }, [mode, parsedInput, perGramRate]);

  const computedGrams = useMemo(() => {
    if (mode === 'grams') return parsedInput;
    if (perGramRate <= 0) return 0;
    return parsedInput / perGramRate;
  }, [mode, parsedInput, perGramRate]);

  const handleMetalChange = (nextKey: MetalKey) => {
    setMetalKey(nextKey);
    if (mode === 'grams') {
      setInputValue(nextKey === 'silver' ? '100' : '10');
    }
  };

  const handleModeToggle = (nextMode: 'grams' | 'amount') => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (nextMode === 'grams') {
      setInputValue(
        computedGrams > 0 ? Number(computedGrams.toFixed(2)).toString() : metalKey === 'silver' ? '100' : '10',
      );
    } else {
      setInputValue(computedAmount > 0 ? String(computedAmount) : '25000');
    }
  };

  const presets =
    mode === 'amount'
      ? AMOUNT_PRESETS
      : metalKey === 'silver'
      ? SILVER_PRESETS
      : GOLD_PRESETS;

  return (
    <section
      id="calculator"
      className="rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-5 shadow-sm sm:p-8"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight text-[#2A0C46]">
            {copy.calcTitle}
          </h2>
          <p className="mt-1 text-sm text-[#5A486C]">{copy.calcSubtitle}</p>
        </div>
        {liveBaseRate > 0 && (
          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-[#6B587E]">
              {copy.liveBaseRateLabel} · {meta.purity}
            </p>
            <p className="text-base font-bold text-[#2A0C46] tabular-nums">
              {formatINR(liveBaseRate)}{' '}
              <span className="text-xs font-normal text-[#6B587E]">
                ({lang === 'mr' ? meta.unitLabelMr : meta.unitLabelEn})
              </span>
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Metal selector */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#4F207A]">{copy.selectMetal}</p>
            <div className="grid grid-cols-3 gap-2">
              {METALS.map((m) => {
                const active = m.key === metalKey;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleMetalChange(m.key)}
                    className={`min-h-[52px] rounded-xl px-2 py-2.5 text-center transition focus-visible:outline-2 focus-visible:outline-[#2A0C46] ${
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
          </div>

          {/* Mode segmented switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F2EBD9] p-1">
            <button
              type="button"
              onClick={() => handleModeToggle('grams')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'grams'
                  ? 'bg-[#FCF9F2] text-[#2A0C46] shadow-xs'
                  : 'text-[#5A486C] hover:text-[#2A0C46]'
              }`}
            >
              {copy.modeGramsToAmount}
            </button>
            <button
              type="button"
              onClick={() => handleModeToggle('amount')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'amount'
                  ? 'bg-[#FCF9F2] text-[#2A0C46] shadow-xs'
                  : 'text-[#5A486C] hover:text-[#2A0C46]'
              }`}
            >
              {copy.modeAmountToGrams}
            </button>
          </div>

          {/* Numeric input */}
          <div>
            <label
              htmlFor="calc-input"
              className="mb-2 flex items-center justify-between text-xs font-semibold text-[#4F207A]"
            >
              <span>{mode === 'grams' ? copy.weightLabel : copy.amountLabel}</span>
              <span className="tabular-nums text-[#6B587E]">
                {perGramRate > 0
                  ? `${formatINR(perGramRate, perGramRate >= 1000 ? 0 : 2)} / ${copy.gramsUnit}`
                  : ''}
              </span>
            </label>
            <div className="relative">
              <input
                id="calc-input"
                type="number"
                inputMode="decimal"
                min="0"
                step={mode === 'grams' ? '0.01' : '100'}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="min-h-[56px] w-full rounded-2xl border border-[#D8CBB0] bg-white px-4 pr-16 text-2xl font-bold text-[#2A0C46] tabular-nums placeholder:text-[#A496B3] focus:border-[#2A0C46] focus:outline-none focus:ring-2 focus:ring-[#D8B44A]/40"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B587E]">
                {mode === 'grams' ? copy.gramsUnit : 'INR'}
              </span>
            </div>

            {/* Quick presets */}
            <div className="mt-3 flex flex-wrap gap-2">
              {presets.map((val) => {
                const isSelected = parsedInput === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setInputValue(String(val))}
                    className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold tabular-nums transition ${
                      isSelected
                        ? 'bg-[#D8B44A] text-[#1A062B]'
                        : 'border border-[#E5D9BE] bg-[#FAF6EE] text-[#3B1460] hover:bg-[#F2EBD9]'
                    }`}
                  >
                    {mode === 'grams' ? `${val}${copy.gramsUnit}` : formatINR(val)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result panel */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#2A0C46] p-6 text-[#FAF6EE] lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#E6CB78]">
              <span>{mode === 'grams' ? copy.estimatedAmount : copy.estimatedWeight}</span>
              <ArrowLeftRight className="h-4 w-4 opacity-80" />
            </div>

            <div className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight text-white tabular-nums sm:text-5xl">
              {mode === 'grams'
                ? formatINR(computedAmount)
                : `${formatNumberIN(computedGrams, 3)} ${copy.gramsUnit}`}
            </div>

            <p className="mt-2 text-xs font-medium text-[#E6CB78]">
              {copy.ratePlusGst}
              <span className="mx-1.5 opacity-60" aria-hidden="true">
                ·
              </span>
              {lang === 'mr' ? meta.nameMr : meta.nameEn}
            </p>

            <div className="mt-5 space-y-2.5 border-t border-[#E6CB78]/20 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#E5D9BE]/80">{copy.perGram}</span>
                <span className="font-semibold text-white tabular-nums">
                  {perGramRate > 0 ? formatINR(perGramRate, 2) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#E5D9BE]/80">
                  {lang === 'mr' ? meta.unitLabelMr : meta.unitLabelEn}
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {liveBaseRate > 0 ? formatINR(liveBaseRate) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#E5D9BE]/80">
                  {mode === 'grams' ? copy.weightLabel : copy.estimatedAmount}
                </span>
                <span className="font-semibold text-[#E6CB78] tabular-nums">
                  {mode === 'grams'
                    ? `${formatNumberIN(computedGrams, 3)} ${copy.gramsUnit}`
                    : formatINR(computedAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={computedGrams <= 0 || liveBaseRate <= 0}
              onClick={() => onBookEstimate(metalKey, Number(computedGrams.toFixed(3)))}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D8B44A] px-5 py-3 text-sm font-semibold text-[#1A062B] hover:bg-[#E6CB78] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition"
            >
              <span>{copy.bookThisEstimate}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-xs leading-relaxed text-[#E5D9BE]/75">{copy.gstNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
