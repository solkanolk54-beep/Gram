import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Package } from 'lucide-react';
import type { CurrencyCode, ExchangeRates, LanguageCode, Listing } from '../types';
import { CATEGORY_IMAGES, formatQuantity } from '../lib/marketplace';
import { formatDisplayPrice } from '../lib/currency';
import { TRANSLATIONS } from '../lib/i18n';

interface ListingCardProps {
  listing: Listing;
  language: LanguageCode;
  displayCurrency: CurrencyCode | 'ORIGINAL';
  rates: ExchangeRates;
  onSelect: (listing: Listing) => void;
}

export function ListingCard({
  listing,
  language,
  displayCurrency,
  rates,
  onSelect,
}: ListingCardProps) {
  const [imgError, setImgError] = useState(false);
  const t = TRANSLATIONS[language];
  const imageSrc = listing.image_url || CATEGORY_IMAGES[listing.category];
  const isWanted = listing.type === 'wanted';
  const qvStatus = listing.quality_verification?.verification_status ?? 'unverified';
  const priceDisplay = formatDisplayPrice(
    listing.price_amount,
    listing.currency,
    displayCurrency,
    rates,
    listing.unit,
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E3E7E1] bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#C7D0C5]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F4F0]">
        {!imgError ? (
          <img
            src={imageSrc}
            alt={`${listing.title} — ${listing.origin_location}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F1F4F0] p-4 text-center text-[#526058]">
            <Package className="h-8 w-8 text-[#14532D]" aria-hidden="true" />
            <span className="text-xs font-medium">{t.categories[listing.category]}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata kicker — zero pill spam */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#526058]">
          <span className="truncate">
            {t.categories[listing.category]} · {listing.origin_location}
          </span>
          <span
            className={`shrink-0 font-semibold ${
              isWanted ? 'text-[#9A3412]' : 'text-[#14532D]'
            }`}
          >
            {isWanted ? t.filters.wanted : t.filters.forSale}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 font-display text-base font-semibold leading-snug text-[#14221B]">
          {listing.title}
        </h3>

        <p className="mt-1.5 text-xs text-[#526058]">
          {listing.organization?.name ?? 'Verified Partner'} · {listing.destination_location}
        </p>

        {/* Tabular commercial metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E3E7E1] pt-3.5">
          <div>
            <div className="text-[11px] text-[#526058]">
              {isWanted ? t.card.targetPrice : t.card.unitPrice}
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221B] tabular-nums">
              {priceDisplay.primary}
            </div>
            {priceDisplay.secondary && (
              <div className="font-mono text-[11px] text-[#526058] tabular-nums">
                {priceDisplay.secondary}
              </div>
            )}
          </div>
          <div>
            <div className="text-[11px] text-[#526058]">
              {isWanted ? t.card.requiredVol : t.card.availableVol}
            </div>
            <div className="mt-0.5 font-mono text-sm font-medium text-[#14221B] tabular-nums">
              {formatQuantity(listing.available_quantity, listing.unit)}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#526058]">
          <span className="truncate">{listing.commercial_terms}</span>
          <span className="font-mono shrink-0 tabular-nums">
            {t.card.minOrder} {formatQuantity(listing.min_quantity, listing.unit)}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#E3E7E1] pt-3.5">
          <div className="flex items-center gap-3 text-xs">
            {qvStatus === 'verified' ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.verification.verified}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#526058]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.verification[qvStatus]}</span>
              </span>
            )}
            {listing.priority_tag !== 'standard' && (
              <span
                className={`font-medium ${
                  listing.priority_tag === 'urgent'
                    ? 'text-[#B91C1C]'
                    : listing.priority_tag === 'premium'
                      ? 'text-[#14532D]'
                      : 'text-[#526058]'
                }`}
              >
                · {t.tags[listing.priority_tag]}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelect(listing)}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-[#14532D] hover:text-[#0F3F22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            <span>{t.card.inspectLot}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
