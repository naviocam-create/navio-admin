// Symbol lookup for ISO 4217 currency codes, keyed the same way sellers/
// drivers/riders store `local_currency` on a withdrawal request. Mirrors
// NAVIO/src/Assets/Helpers/currencyMap.js (app side) and
// caneda-halal-backend/src/app/services/currencyMap.js (backend side) —
// keep symbols in sync if either of those changes.
const CURRENCY_SYMBOLS = {
  CAD: 'CA$', USD: '$', MXN: 'MX$', GBP: '£', EUR: '€', CHF: 'CHF',
  SEK: 'kr', NOK: 'kr', DKK: 'kr', PLN: 'zł', TRY: '₺', AED: 'د.إ',
  SAR: '﷼', QAR: 'QR', KWD: 'KD', BHD: 'BD', JOD: 'JD', ILS: '₪',
  EGP: 'E£', PKR: '₨', INR: '₹', BDT: '৳', LKR: '₨', NPR: '₨',
  MYR: 'RM', IDR: 'Rp', SGD: 'S$', PHP: '₱', THB: '฿', JPY: '¥',
  CNY: '¥', KRW: '₩', HKD: 'HK$', NGN: '₦', GHS: 'GH₵', KES: 'KSh',
  ZAR: 'R', MAD: 'MAD', DZD: 'DA', TND: 'DT', ETB: 'Br', AUD: 'A$',
  NZD: 'NZ$', XAF: 'FCFA ', XOF: 'CFA ',
};

export function getCurrencySymbol(currencyCode) {
  if (!currencyCode) return 'FCFA ';
  return CURRENCY_SYMBOLS[currencyCode.toUpperCase()] || currencyCode;
}
