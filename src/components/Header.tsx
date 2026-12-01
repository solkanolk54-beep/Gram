import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import type { LanguageCode } from '../types';
import { TRANSLATIONS } from '../lib/i18n';

export type ActiveRoute =
  | 'offers'
  | 'quality'
  | 'shipments'
  | 'inquiries'
  | 'how-it-works'
  | 'knowledge';

interface HeaderProps {
  activeRoute: ActiveRoute;
  language: LanguageCode;
  onNavigate: (route: ActiveRoute) => void;
  onOpenWizard: () => void;
}

export function Header({
  activeRoute,
  language,
  onNavigate,
  onOpenWizard,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = TRANSLATIONS[language];

  const navItems: { id: ActiveRoute; label: string }[] = [
    { id: 'offers', label: t.nav.offers },
    { id: 'quality', label: t.nav.quality },
    { id: 'shipments', label: t.nav.shipments },
    { id: 'how-it-works', label: t.nav.howItWorks },
    { id: 'knowledge', label: t.nav.knowledge },
  ];

  const handleNavClick = (route: ActiveRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E3E7E1] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('offers')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 text-[#14532D]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 21V9" />
            <path d="M12 13c-4 0-7-2.5-7-6.5 3.5 0 6.2 1.8 7 5" />
            <path d="M12 10c4 0 7-2.5 7-6.5-3.5 0-6.2 1.8-7 5" />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-[#14221B]">
            Gram
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D] ${
                  isActive
                    ? 'border-[#14532D] text-[#14221B]'
                    : 'border-transparent text-[#526058] hover:text-[#14221B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWizard}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#0F3F22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.postOffer}</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E7E1] text-[#14221B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E3E7E1] bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-start text-sm font-medium ${
                    isActive
                      ? 'bg-[#F1F4F0] text-[#14532D]'
                      : 'text-[#526058] hover:bg-[#F8F9F7] hover:text-[#14221B]'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
