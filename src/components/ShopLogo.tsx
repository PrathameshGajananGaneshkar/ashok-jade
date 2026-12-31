import {useState} from 'react';
import {SHOP_INFO} from '../types';

interface ShopLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ShopLogoProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
};

export function ShopLogo({size = 'md', className = ''}: ShopLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative shrink-0 overflow-hidden rounded-full bg-[#2A0C46] ring-1 ring-[#D8B44A]/70 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={SHOP_INFO.logoUrl}
          alt={SHOP_INFO.nameEn}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-110"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#2A0C46] font-display text-2xl font-bold text-[#E6CB78]">
          A
        </div>
      )}
    </div>
  );
}
