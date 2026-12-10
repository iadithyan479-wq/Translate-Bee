import { CurrencyMeta } from '../types';

// Baseline offline travel exchange rates (per 1 USD), automatically updated when online via /api/rates
export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', region: 'United States', usdRate: 1.0 },
  { code: 'EUR', symbol: '€', name: 'Euro', region: 'Eurozone', usdRate: 0.92 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', region: 'Japan', usdRate: 152.4 },
  { code: 'GBP', symbol: '£', name: 'British Pound', region: 'United Kingdom', usdRate: 0.79 },
  { code: 'MXN', symbol: '$', name: 'Mexican Peso', region: 'Mexico', usdRate: 19.85 },
  { code: 'CAD', symbol: '$', name: 'Canadian Dollar', region: 'Canada', usdRate: 1.39 },
  { code: 'AUD', symbol: '$', name: 'Australian Dollar', region: 'Australia', usdRate: 1.53 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', region: 'Switzerland', usdRate: 0.88 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', region: 'China', usdRate: 7.24 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', region: 'South Korea', usdRate: 1385.0 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', region: 'India', usdRate: 84.4 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', region: 'Brazil', usdRate: 5.78 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', region: 'Thailand', usdRate: 34.1 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', region: 'Singapore', usdRate: 1.33 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', region: 'United Arab Emirates', usdRate: 3.67 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', region: 'Türkiye', usdRate: 34.45 },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', region: 'Sweden', usdRate: 10.65 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', region: 'New Zealand', usdRate: 1.67 },
];

export const DEFAULT_RATES_MAP: Record<string, number> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.usdRate])
);
