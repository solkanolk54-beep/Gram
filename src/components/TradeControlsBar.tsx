import { useState } from 'react';
import { Globe, Inbox, Settings2, Shield, Sliders } from 'lucide-react';
import type {
  AuthUser,
  CurrencyCode,
  ExchangeRates,
  LanguageCode,
  UserRole,
} from '../types';
import { TRANSLATIONS } from '../lib/i18n';

interface TradeControlsBarProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  displayCurrency: CurrencyCode | 'ORIGINAL';
  onCurrencyChange: (currency: CurrencyCode | 'ORIGINAL') => void;
  rates: ExchangeRates;
  onRatesChange: (next: ExchangeRates) => void;
  authUser: AuthUser | null;
  onRoleChange: (role: UserRole) => void;
  onOpenInquiries: () => void;
  openInquiriesCount: number;
}

const ROLES: UserRole[] = [
  'seller_producer',
  'buyer_importer',
  'quality_inspector',
  'admin_logistics',
];

export function TradeControlsBar({
  language,
  onLanguageChange,
  displayCurrency,
  onCurrencyChange,
  rates,
  onRatesChange,
  authUser,
  onRoleChange,
  onOpenInquiries,
  openInquiriesCount,
}: TradeControlsBarProps) {
  const [ratesOpen, setRatesOpen] = useState(false);
  const [eurInput, setEurInput] = useState(String(rates.EUR));
  const [dzdInput, setDzdInput] = useState(String(rates.DZD));
  const t = TRANSLATIONS[language];

  const handleSaveRates = (e: React.FormEvent) => {
    e.preventDefault();
    const eur = Number(eurInput);
    const dzd = Number(dzdInput);
    if (eur > 0 && dzd > 0) {
      onRatesChange({ USD: 1, EUR: eur, DZD: dzd });
      setRatesOpen(false);
    }
  };

  return (
    <div className="no-print border-b border-[#E3E7E1] bg-[#F1F4F0]">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        {/* Left: Language & Multi-Currency Switchers */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#526058]" aria-hidden="true" />
            <span className="sr-only">{t.controls.language}</span>
            <div className="flex items-center rounded-md border border-[#E3E7E1] bg-white p-0.5">
              {(['en', 'fr', 'ar'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  className={`whitespace-nowrap rounded px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                    language === lang
                      ? 'bg-[#14532D] text-white'
                      : 'text-[#526058] hover:text-[#14221B]'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex items-center gap-1.5">
            <span className="text-[#526058] hidden sm:inline">{t.controls.currency}:</span>
            <div className="flex items-center rounded-md border border-[#E3E7E1] bg-white p-0.5">
              {(['ORIGINAL', 'DZD', 'EUR', 'USD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => onCurrencyChange(cur)}
                  className={`whitespace-nowrap rounded px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                    displayCurrency === cur
                      ? 'bg-[#14532D] text-white'
                      : 'text-[#526058] hover:text-[#14221B]'
                  }`}
                >
                  {cur === 'ORIGINAL' ? 'BASE' : cur}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setEurInput(String(rates.EUR));
                setDzdInput(String(rates.DZD));
                setRatesOpen((prev) => !prev);
              }}
              aria-expanded={ratesOpen}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#E3E7E1] bg-white px-2 py-1 text-[11px] font-medium text-[#526058] hover:text-[#14221B]"
            >
              <Sliders className="h-3 w-3" aria-hidden="true" />
              <span>{t.controls.ratesBtn}</span>
            </button>

            {ratesOpen && (
              <form
                onSubmit={handleSaveRates}
                className="absolute start-0 top-9 z-40 w-64 rounded-xl border border-[#E3E7E1] bg-white p-4 shadow-lg"
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-semibold text-[#14221B]">
                  <Settings2 className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                  <span>Reference Rates (1 USD Base)</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label htmlFor="rate-eur" className="block text-[11px] text-[#526058]">
                      1 USD = EUR
                    </label>
                    <input
                      id="rate-eur"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={eurInput}
                      onChange={(e) => setEurInput(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] px-2.5 py-1 font-mono text-xs text-[#14221B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="rate-dzd" className="block text-[11px] text-[#526058]">
                      1 USD = DZD
                    </label>
                    <input
                      id="rate-dzd"
                      type="number"
                      step="0.5"
                      min="1"
                      value={dzdInput}
                      onChange={(e) => setDzdInput(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] px-2.5 py-1 font-mono text-xs text-[#14221B]"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setRatesOpen(false)}
                      className="rounded-md px-2.5 py-1 text-xs text-[#526058] hover:bg-[#F8F9F7]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-md bg-[#14532D] px-3 py-1 text-xs font-medium text-white hover:bg-[#0F3F22]"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Demo Role Switcher + Trade Inquiries Shortcut */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
            <label htmlFor="demo-role-select" className="text-[#526058] whitespace-nowrap">
              {t.controls.demoRole}:
            </label>
            <select
              id="demo-role-select"
              value={authUser?.role ?? 'seller_producer'}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1 text-xs font-medium text-[#14221B] focus:border-[#14532D] focus:outline-none"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t.roles[r].label}
                </option>
              ))}
            </select>
            {authUser && (
              <span className="hidden xl:inline text-[11px] text-[#526058] truncate max-w-[200px]">
                · {authUser.org_name}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenInquiries}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1 text-xs font-medium text-[#14221B] hover:border-[#14532D] hover:text-[#14532D]"
          >
            <Inbox className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
            <span>{t.nav.inquiries}</span>
            <span className="font-mono text-[11px] text-[#14532D] tabular-nums">
              ({openInquiriesCount})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
