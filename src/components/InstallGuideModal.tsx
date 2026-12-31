import {useEffect, useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import type {CopyDict} from '../i18n';
import {ShopLogo} from './ShopLogo';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  copy: CopyDict;
  isIOS: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallPrompt: () => Promise<boolean>;
}

export function InstallGuideModal({
  open,
  onClose,
  copy,
  isIOS,
  isInstallable,
  isInstalled,
  onInstallPrompt,
}: InstallGuideModalProps) {
  const [tab, setTab] = useState<'android' | 'iphone'>(isIOS ? 'iphone' : 'android');
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(isIOS ? 'iphone' : 'android');
    }
  }, [open, isIOS]);

  if (!open) return null;

  const steps = tab === 'android' ? copy.androidSteps : copy.iphoneSteps;

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const accepted = await onInstallPrompt();
      if (accepted) onClose();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A062B]/65 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="sheet-enter w-full max-w-md rounded-t-3xl bg-[#FCF9F2] text-[#221431] shadow-2xl sm:rounded-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#E5D9BE] sm:hidden" />

        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#E5D9BE]">
          <div className="flex items-center gap-3">
            <ShopLogo size="sm" />
            <div>
              <h2
                id="install-guide-title"
                className="font-display text-2xl font-bold leading-tight text-[#2A0C46]"
              >
                {copy.installGuideTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#6B587E]">
                अशोक जड़े &amp; सन्स राजुरेश्वर ज्वैलर्स
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#4F207A] hover:bg-[#F0E8F7] transition-colors focus-visible:outline-2 focus-visible:outline-[#2A0C46]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <p className="text-sm leading-relaxed text-[#4A3A5B]">{copy.installGuideIntro}</p>

          {isInstalled && (
            <div className="rounded-xl bg-[#F0E8F7] px-4 py-3 text-sm font-medium text-[#2A0C46]">
              {copy.alreadyInstalled}
            </div>
          )}

          {isInstallable && !isInstalled && (
            <button
              type="button"
              disabled={installing}
              onClick={handleInstallClick}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2A0C46] px-5 py-3 text-sm font-semibold text-[#FBF4DC] shadow-sm hover:bg-[#3B1460] active:scale-[0.99] transition"
            >
              <Download className="h-4 w-4 text-[#E6CB78]" />
              {copy.installNowButton}
            </button>
          )}

          {/* Segmented Android / iPhone switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F2EBD9] p-1">
            <button
              type="button"
              onClick={() => setTab('android')}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'android'
                  ? 'bg-[#2A0C46] text-[#FBF4DC] shadow-xs'
                  : 'text-[#4A3A5B] hover:text-[#2A0C46]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              {copy.androidTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('iphone')}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'iphone'
                  ? 'bg-[#2A0C46] text-[#FBF4DC] shadow-xs'
                  : 'text-[#4A3A5B] hover:text-[#2A0C46]'
              }`}
            >
              <Share className="h-3.5 w-3.5" />
              {copy.iphoneTab}
            </button>
          </div>

          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FBF4DC] text-xs font-bold text-[#9E7416] ring-1 ring-[#D8B44A]/50 tabular-nums">
                  {index + 1}
                </span>
                <span className="text-sm leading-relaxed text-[#2F1E3F]">{step}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#D8CBB0] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#2A0C46] hover:bg-[#F2EBD9] transition-colors"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
}
