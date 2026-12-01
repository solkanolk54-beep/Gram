import type { CurrencyCode, ExchangeRates, UnitType } from '../types';

export const DEFAULT_EXCHANGE_RATES: ExchangeRates = {
  USD: 1,
  EUR: 0.92,
  DZD: 134.5,
};

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: ExchangeRates,
): number {
  if (from === to) return amount;
  const fromRate = rates[from] > 0 ? rates[from] : DEFAULT_EXCHANGE_RATES[from];
  const toRate = rates[to] > 0 ? rates[to] : DEFAULT_EXCHANGE_RATES[to];
  const usdEquivalent = amount / fromRate;
  return usdEquivalent * toRate;
}

export function formatCurrencyAmount(
  amount: number,
  currency: CurrencyCode,
  unit?: UnitType,
): string {
  const formatted =
    currency === 'DZD'
      ? `${Math.round(amount).toLocaleString('en-US')} DZD`
      : currency === 'EUR'
        ? `€${amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        : `$${amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`;
  return unit ? `${formatted} / ${unit}` : formatted;
}

export function formatDisplayPrice(
  baseAmount: number,
  baseCurrency: CurrencyCode,
  displayCurrency: CurrencyCode | 'ORIGINAL',
  rates: ExchangeRates,
  unit?: UnitType,
): { primary: string; secondary: string | null } {
  const original = formatCurrencyAmount(baseAmount, baseCurrency, unit);
  if (displayCurrency === 'ORIGINAL' || displayCurrency === baseCurrency) {
    return { primary: original, secondary: null };
  }
  const converted = convertCurrency(baseAmount, baseCurrency, displayCurrency, rates);
  return {
    primary: formatCurrencyAmount(converted, displayCurrency, unit),
    secondary: original,
  };
}
