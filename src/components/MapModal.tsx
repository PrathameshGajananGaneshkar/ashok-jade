import {ExternalLink, MapPin, X} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {SHOP_INFO, type Language} from '../types';

interface MapModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  copy: CopyDict;
}

export function MapModal({open, onClose, lang, copy}: MapModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A062B]/70 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-modal-title"
      onClick={onClose}
    >
      <div
        className="sheet-enter flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[#FCF9F2] text-[#221431] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#E5D9BE] sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5D9BE] px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2A0C46] text-[#E6CB78]">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="map-modal-title"
                className="font-display text-2xl font-bold leading-tight text-[#2A0C46]"
              >
                {lang === 'mr' ? SHOP_INFO.nameMr : SHOP_INFO.nameEn}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5A486C]">
                {lang === 'mr' ? SHOP_INFO.addressMr : SHOP_INFO.addressEn}
              </p>
            </div>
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

        {/* Embedded Google Map */}
        <div className="w-full bg-[#F2EBD9]">
          <iframe
            title="Ashok Jade & Sons Rajureshwar Jewellers Location"
            src={SHOP_INFO.mapsEmbedUrl}
            className="h-[360px] w-full border-0 sm:h-[420px]"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5D9BE] bg-[#FCF9F2] px-5 py-4 pb-safe sm:px-6">
          <a
            href={SHOP_INFO.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2A0C46] px-4 py-2.5 text-sm font-semibold text-[#FBF4DC] hover:bg-[#3B1460] transition sm:flex-none"
          >
            <ExternalLink className="h-4 w-4 text-[#E6CB78]" />
            <span>{copy.mapsLocation}</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[46px] items-center justify-center rounded-xl border border-[#D8CBB0] px-5 py-2.5 text-sm font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
}
