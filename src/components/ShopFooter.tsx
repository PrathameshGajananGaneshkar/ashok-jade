import {useState} from 'react';
import {
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {SHOP_INFO, buildWhatsAppUrl, type Language} from '../types';
import {MapModal} from './MapModal';
import {ShopLogo} from './ShopLogo';

interface ShopFooterProps {
  lang: Language;
  copy: CopyDict;
  onOpenAdmin: () => void;
}

export function ShopFooter({
  lang,
  copy,
  onOpenAdmin,
}: ShopFooterProps) {
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: SHOP_INFO.nameEn,
      text: `${SHOP_INFO.nameEn} (${SHOP_INFO.nameMr}) — Live Gold & Silver Rates, Chikhli`,
      url: window.location.origin,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <footer className="mt-12 bg-[#2A0C46] text-[#FAF6EE] pb-24 lg:pb-10">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Big touch quick actions */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <a
            href={`tel:${SHOP_INFO.phone}`}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#D8B44A] px-4 py-3 text-sm font-bold text-[#1A062B] hover:bg-[#E6CB78] transition"
          >
            <Phone className="h-4 w-4" />
            <span>{copy.callShop}</span>
          </a>

          <a
            href={buildWhatsAppUrl(
              `Namaskar ${SHOP_INFO.nameEn}, I would like to enquire about today's gold/silver rates.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#3B1460] px-4 py-3 text-sm font-semibold text-[#FBF4DC] ring-1 ring-[#E6CB78]/35 hover:bg-[#4F207A] transition"
          >
            <MessageCircle className="h-4 w-4 text-[#E6CB78]" />
            <span>{copy.whatsappShop}</span>
          </a>

          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#3B1460] px-4 py-3 text-sm font-semibold text-[#FBF4DC] ring-1 ring-[#E6CB78]/35 hover:bg-[#4F207A] transition"
          >
            <Share2 className="h-4 w-4 text-[#E6CB78]" />
            <span>{copy.shareApp}</span>
          </button>

          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#3B1460] px-4 py-3 text-sm font-semibold text-[#FBF4DC] ring-1 ring-[#E6CB78]/35 hover:bg-[#4F207A] transition"
          >
            <MapPin className="h-4 w-4 text-[#E6CB78]" />
            <span>{copy.mapsLocation}</span>
          </button>
        </div>

        {copiedNotice && (
          <p className="mt-3 text-center text-xs font-medium text-[#E6CB78]">
            {copy.copiedLink}
          </p>
        )}

        {/* Showroom details */}
        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E6CB78]/20 pt-8 md:grid-cols-12 md:items-start">
          <div className="flex items-start gap-4 md:col-span-5">
            <ShopLogo size="md" />
            <div>
              <p className="font-display text-2xl font-bold leading-snug text-[#FFFFFF]">
                {lang === 'mr' ? SHOP_INFO.nameMr : SHOP_INFO.nameEn}
              </p>
              <p className="mt-1 text-xs text-[#E6CB78]">
                {lang === 'mr' ? SHOP_INFO.nameEn : SHOP_INFO.nameMr}
              </p>
            </div>
          </div>

          <div className="space-y-1 md:col-span-4">
            <p className="text-xs font-semibold text-[#E6CB78]">{copy.footerAddressLabel}</p>
            <p className="text-sm leading-relaxed text-[#E5D9BE]">
              {lang === 'mr' ? SHOP_INFO.addressMr : SHOP_INFO.addressEn}
            </p>
          </div>

          <div className="space-y-1 md:col-span-3">
            <p className="text-xs font-semibold text-[#E6CB78]">{copy.footerPhoneLabel}</p>
            <a
              href={`tel:${SHOP_INFO.phone}`}
              className="block text-xl font-bold text-white tabular-nums hover:text-[#E6CB78] transition-colors"
            >
              +91 {SHOP_INFO.phone}
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6CB78]/15 pt-5 text-xs text-[#E5D9BE]/75">
          <span>{copy.copyright}</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-[#E5D9BE]/85 hover:text-white transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
            {copy.adminPortal}
          </button>
        </div>
      </div>

      <MapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        lang={lang}
        copy={copy}
      />
    </footer>
  );
}
