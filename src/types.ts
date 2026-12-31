export type Language = 'en' | 'mr';

export type MetalKey = 'gold24k' | 'gold22k' | 'silver';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Cancelled';

export interface MetalRate {
  base: number;
  purchase: number;
}

export interface RatesSnapshot {
  gold24k: MetalRate;
  gold22k: MetalRate;
  silver: MetalRate;
  updatedAt: string;
  updatedBy: string;
  isDefault?: boolean;
}

export const DEFAULT_RATES: RatesSnapshot = {
  gold24k: {base: 87500, purchase: 85800},
  gold22k: {base: 80200, purchase: 78400},
  silver: {base: 98500, purchase: 95500},
  updatedAt: new Date().toISOString(),
  updatedBy: 'Ashok Jade & Sons',
  isDefault: true,
};

export interface BookingRecord {
  id: string;
  bookingCode: string;
  metal: MetalKey;
  purity: string;
  unitGrams: number;
  weightGrams: number;
  baseRateAtBooking: number;
  perGramRate: number;
  estimatedTotal: number;
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  phoneVerified: boolean;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface MetalMeta {
  key: MetalKey;
  purity: string;
  unitGrams: number;
  unitLabelEn: string;
  unitLabelMr: string;
  nameEn: string;
  nameMr: string;
  shortEn: string;
  shortMr: string;
  image: string;
}

export const SHOP_INFO = {
  nameEn: 'Ashok Jade & Sons Rajureshwar Jewellers',
  shortNameEn: 'Ashok Jade & Sons',
  subNameEn: 'Rajureshwar Jewellers',
  nameMr: 'अशोक जड़े & सन्स राजुरेश्वर ज्वैलर्स',
  addressEn: 'Anuradha Urban, opposite Central Bank, Siddhartha Nagar, Chikhli, Maharashtra 443201',
  addressMr: 'अनुराधा अर्बन, सेंट्रल बँकेसमोर, सिद्धार्थ नगर, चिखली, महाराष्ट्र ४४३२०१',
  phone: '7057540836',
  phoneIntl: '917057540836',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Anuradha+Urban+opposite+Central+Bank+Siddhartha+Nagar+Chikhli+Maharashtra+443201',
  mapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2888.583305106446!2d76.25725237385463!3d20.340296511071124!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bda1117c59e10e3%3A0x4394bac482cff47e!2sAshok%20Jade%20%26%20Sons%20Rajureshwar%20Jewellers!5e1!3m2!1sen!2sin!4v1798706221010!5m2!1sen!2sin',
  logoUrl: '/src/assets/images/shop_logo_a_1798704530287.jpg',
  heroImageUrl: '/src/assets/images/hero_gold_jewellery_1798704530830.jpg',
} as const;

export const METALS: MetalMeta[] = [
  {
    key: 'gold24k',
    purity: '99.50%',
    unitGrams: 10,
    unitLabelEn: 'per 10g',
    unitLabelMr: 'प्रति १० ग्रॅम',
    nameEn: '24K Gold',
    nameMr: '२४ कॅरेट सोने',
    shortEn: '24K Gold',
    shortMr: '२४ कॅ. सोने',
    image: '/src/assets/images/card_gold_bullion_1798704530341.jpg',
  },
  {
    key: 'gold22k',
    purity: '91.6%',
    unitGrams: 10,
    unitLabelEn: 'per 10g',
    unitLabelMr: 'प्रति १० ग्रॅम',
    nameEn: '22K Gold',
    nameMr: '२२ कॅरेट सोने',
    shortEn: '22K Gold',
    shortMr: '२२ कॅ. सोने',
    image: '/src/assets/images/hero_gold_jewellery_1798704530830.jpg',
  },
  {
    key: 'silver',
    purity: '99.9%',
    unitGrams: 1000,
    unitLabelEn: 'per 1000g',
    unitLabelMr: 'प्रति १००० ग्रॅम',
    nameEn: 'Silver',
    nameMr: 'चांदी',
    shortEn: 'Silver',
    shortMr: 'चांदी',
    image: '/src/assets/images/card_silver_bullion_1798704531603.jpg',
  },
];

export function formatINR(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatNumberIN(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDateTime(iso: string, lang: Language): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString(lang === 'mr' ? 'mr-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

export function getMetalMeta(key: MetalKey): MetalMeta {
  return METALS.find((m) => m.key === key) ?? METALS[0];
}

export function getPerGramRate(baseRate: number, unitGrams: number): number {
  return baseRate / unitGrams;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SHOP_INFO.phoneIntl}?text=${encodeURIComponent(message)}`;
}
