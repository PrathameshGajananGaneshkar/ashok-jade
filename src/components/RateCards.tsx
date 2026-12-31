import {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {
  METALS,
  formatINR,
  getPerGramRate,
  type Language,
  type MetalKey,
  type RatesSnapshot,
} from '../types';

interface RateCardsProps {
  rates: RatesSnapshot | null;
  loading: boolean;
  lang: Language;
  copy: CopyDict;
  flashKey: number;
  onBookMetal: (metal: MetalKey) => void;
}

export function RateCards({
  rates,
  loading,
  lang,
  copy,
  flashKey,
  onBookMetal,
}: RateCardsProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {METALS.map((metal, idx) => {
        const rate = rates ? rates[metal.key] : null;
        const perGramBase = rate ? getPerGramRate(rate.base, metal.unitGrams) : 0;
        const isPrimary = idx === 0;
        const isSilver = metal.key === 'silver';
        const imgFailed = Boolean(failedImages[metal.key]);

        return (
          <article
            key={metal.key}
            className={`group flex flex-col overflow-hidden rounded-3xl border transition-transform duration-200 hover:-translate-y-0.5 ${
              isPrimary
                ? 'border-[#C69A28]/60 bg-[#2A0C46] text-[#FAF6EE] shadow-lg shadow-[#2A0C46]/15'
                : 'border-[#E5D9BE] bg-[#FCF9F2] text-[#221431] shadow-sm'
            }`}
          >
            {/* Visual macro strip */}
            <div className="relative h-36 w-full overflow-hidden bg-[#2A0C46]">
              {!imgFailed ? (
                <img
                  src={metal.image}
                  alt={lang === 'mr' ? metal.nameMr : metal.nameEn}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({...prev, [metal.key]: true}))}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div
                  className={`h-full w-full ${
                    isSilver
                      ? 'bg-gradient-to-br from-slate-200 via-slate-300 to-[#3B1460]'
                      : 'bg-gradient-to-br from-[#2A0C46] via-[#4F207A] to-[#9E7416]'
                  }`}
                />
              )}
              <div
                className={`absolute inset-0 ${
                  isPrimary
                    ? 'bg-gradient-to-t from-[#2A0C46] via-[#2A0C46]/45 to-transparent'
                    : 'bg-gradient-to-t from-[#1A062B]/80 via-[#1A062B]/25 to-transparent'
                }`}
              />
              <div className="absolute inset-x-5 bottom-3 flex items-end justify-between gap-2">
                <div>
                  <h3 className="font-display text-3xl font-bold leading-none tracking-tight text-[#FCF9F2]">
                    {lang === 'mr' ? metal.nameMr : metal.nameEn}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[#E6CB78]">
                    {metal.purity}
                    <span className="mx-1.5 opacity-60" aria-hidden="true">
                      ·
                    </span>
                    {lang === 'mr' ? metal.unitLabelMr : metal.unitLabelEn}
                    <span className="mx-1.5 opacity-60" aria-hidden="true">
                      ·
                    </span>
                    {copy.ratePlusGst}
                  </p>
                </div>
              </div>
            </div>

            {/* Rates body */}
            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div className="space-y-4">
                {/* Base Rate (Shop Selling) */}
                <div
                  key={`base-${metal.key}-${flashKey}`}
                  className={`rounded-2xl px-3.5 py-3 -mx-1 ${
                    flashKey > 0 ? 'rate-flash' : ''
                  } ${
                    isPrimary ? 'bg-[#3B1460]/70' : 'bg-[#F2EBD9]/75'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isPrimary ? 'text-[#E6CB78]' : 'text-[#4F207A]'
                      }`}
                    >
                      {copy.baseRate}
                    </span>
                    <span
                      className={`text-xs ${
                        isPrimary ? 'text-[#E5D9BE]/85' : 'text-[#6B587E]'
                      }`}
                    >
                      {copy.baseRateSub}
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 text-3xl sm:text-[2.1rem] font-bold leading-tight tracking-tight tabular-nums ${
                      isPrimary ? 'text-[#FFFFFF]' : 'text-[#2A0C46]'
                    }`}
                  >
                    {loading || !rate ? '—' : formatINR(rate.base)}
                  </div>
                  <div
                    className={`mt-1 text-xs tabular-nums ${
                      isPrimary ? 'text-[#E5D9BE]/80' : 'text-[#6B587E]'
                    }`}
                  >
                    {loading || !rate
                      ? ''
                      : `${formatINR(perGramBase, perGramBase >= 1000 ? 0 : 2)} / ${copy.gramsUnit}`}
                  </div>
                </div>

                {/* Purchase Rate (Shop Buying) */}
                <div
                  className={`flex items-center justify-between gap-3 border-t pt-3.5 ${
                    isPrimary ? 'border-[#E6CB78]/20' : 'border-[#E5D9BE]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        isPrimary ? 'text-[#E5D9BE]' : 'text-[#4A3A5B]'
                      }`}
                    >
                      {copy.purchaseRate}
                    </p>
                    <p
                      className={`text-xs ${
                        isPrimary ? 'text-[#E5D9BE]/70' : 'text-[#6B587E]'
                      }`}
                    >
                      {copy.purchaseRateSub}
                    </p>
                  </div>
                  <div
                    className={`text-right text-xl font-bold tabular-nums ${
                      isPrimary ? 'text-[#E6CB78]' : 'text-[#3B1460]'
                    }`}
                  >
                    {loading || !rate ? '—' : formatINR(rate.purchase)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onBookMetal(metal.key)}
                className={`mt-5 flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[0.99] focus-visible:outline-2 ${
                  isPrimary
                    ? 'bg-[#D8B44A] text-[#1A062B] hover:bg-[#E6CB78] focus-visible:outline-[#E6CB78]'
                    : 'bg-[#2A0C46] text-[#FBF4DC] hover:bg-[#3B1460] focus-visible:outline-[#2A0C46]'
                }`}
              >
                <span>{copy.bookCardCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
