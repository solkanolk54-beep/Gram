import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import type {
  Category,
  CurrencyCode,
  ExchangeRates,
  LanguageCode,
  Listing,
  ListingFilters,
  PriorityTag,
  TradeType,
} from '../types';
import { HERO_IMAGE } from '../lib/marketplace';
import { TRANSLATIONS } from '../lib/i18n';
import { ListingCard } from './ListingCard';
import type { ActiveRoute } from './Header';

interface MarketplaceViewProps {
  listings: Listing[];
  loading: boolean;
  error: string | null;
  filters: ListingFilters;
  language: LanguageCode;
  displayCurrency: CurrencyCode | 'ORIGINAL';
  rates: ExchangeRates;
  onFiltersChange: (next: ListingFilters) => void;
  onResetFilters: () => void;
  onSelectListing: (listing: Listing) => void;
  onNavigate: (route: ActiveRoute) => void;
  onOpenWizard: () => void;
}

const ORIGIN_OPTIONS = [
  { value: 'all', label: 'All Origins & Corridors' },
  { value: 'Biskra', label: 'Biskra, Algeria' },
  { value: 'Blida', label: 'Blida / Mitidja' },
  { value: 'Setif', label: 'Setif Cold Hub' },
  { value: 'Mila', label: 'Mila, Algeria' },
  { value: 'Béjaïa', label: 'Béjaïa / Kabylie' },
  { value: 'Ain Defla', label: 'Ain Defla, Algeria' },
  { value: 'Marseille', label: 'Marseille Corridor (EU)' },
  { value: 'Rotterdam', label: 'Rotterdam Corridor (EU)' },
];

export function MarketplaceView({
  listings,
  loading,
  error,
  filters,
  language,
  displayCurrency,
  rates,
  onFiltersChange,
  onResetFilters,
  onSelectListing,
  onNavigate,
  onOpenWizard,
}: MarketplaceViewProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const t = TRANSLATIONS[language];

  const updateFilter = <K extends keyof ListingFilters>(key: K, value: ListingFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.type !== 'all' ||
    filters.tag !== 'all' ||
    filters.origin !== 'all' ||
    filters.q.trim() !== '' ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.minQty !== undefined;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Split Hero Showcase */}
      <section className="grid grid-cols-1 items-stretch gap-8 overflow-hidden rounded-2xl border border-[#E3E7E1] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
          <div>
            <p className="text-xs font-medium text-[#14532D]">{t.hero.kicker}</p>
            <h1 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-[#14221B] sm:text-4xl">
              {t.hero.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#526058]">
              {t.hero.subtitle}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => updateFilter('type', 'sell')}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F3F22]"
            >
              {t.hero.browseSell}
            </button>
            <button
              type="button"
              onClick={() => updateFilter('type', 'wanted')}
              className="whitespace-nowrap shrink-0 rounded-lg border border-[#E3E7E1] bg-white px-5 py-2.5 text-sm font-medium text-[#14221B] transition-colors hover:bg-[#F8F9F7]"
            >
              {t.hero.browseWanted}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shipments')}
              className="whitespace-nowrap shrink-0 px-3 py-2.5 text-sm font-medium text-[#14532D] hover:underline"
            >
              {t.hero.trackShipment}
            </button>
          </div>
        </div>

        <div className="relative min-h-[240px] bg-[#F1F4F0] lg:col-span-6">
          <img
            src={HERO_IMAGE}
            alt="Mediterranean agri-food export packing courtyard with citrus crates and refrigerated transport"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover lg:h-full"
          />
        </div>
      </section>

      {/* Trade Discovery & Smart Filter Toolbar */}
      <section aria-label="Marketplace filters" className="mt-10 rounded-xl border border-[#E3E7E1] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F4F0] p-1">
            {(['all', 'fruit', 'vegetables', 'preserves', 'other'] as const).map((cat) => {
              const active = filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => updateFilter('category', cat as Category | 'all')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#14221B] shadow-xs'
                      : 'text-[#526058] hover:text-[#14221B]'
                  }`}
                >
                  {cat === 'all' ? t.filters.allCategories : t.categories[cat]}
                </button>
              );
            })}
          </div>

          {/* Priority Placement & Trade Type Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F4F0] p-1">
              {(['all', 'sell', 'wanted'] as const).map((trade) => {
                const active = filters.type === trade;
                return (
                  <button
                    key={trade}
                    type="button"
                    onClick={() => updateFilter('type', trade as TradeType | 'all')}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#14221B] shadow-xs'
                        : 'text-[#526058] hover:text-[#14221B]'
                    }`}
                  >
                    {trade === 'all'
                      ? t.filters.allTrade
                      : trade === 'sell'
                        ? t.filters.forSale
                        : t.filters.wanted}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#F1F4F0] p-1">
              {(['all', 'urgent', 'premium', 'featured'] as const).map((tag) => {
                const active = filters.tag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => updateFilter('tag', tag as PriorityTag | 'all')}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#14221B] shadow-xs'
                        : 'text-[#526058] hover:text-[#14221B]'
                    }`}
                  >
                    {tag === 'all' ? t.filters.allTags : t.tags[tag]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Search, Origin, Sort & Advanced Filters Row */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E3E7E1] pt-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="marketplace-search" className="sr-only">
              {t.filters.searchPlaceholder}
            </label>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526058]"
              aria-hidden="true"
            />
            <input
              id="marketplace-search"
              type="search"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder={t.filters.searchPlaceholder}
              className="w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] py-2 ps-9 pe-3 text-sm text-[#14221B] placeholder:text-[#526058] focus:border-[#14532D] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="origin-filter" className="sr-only">
              Filter by origin or corridor
            </label>
            <select
              id="origin-filter"
              value={filters.origin}
              onChange={(e) => updateFilter('origin', e.target.value)}
              className="w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
            >
              {ORIGIN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value === 'all' ? t.filters.allOrigins : opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="sort-listings" className="sr-only">
              Sort listings
            </label>
            <select
              id="sort-listings"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value as ListingFilters['sort'])}
              className="w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
            >
              <option value="newest">{t.filters.sortNewest}</option>
              <option value="urgency">{t.filters.sortUrgency}</option>
              <option value="price_asc">{t.filters.sortPriceAsc}</option>
              <option value="price_desc">{t.filters.sortPriceDesc}</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E3E7E1] bg-white px-3 py-2 text-xs font-medium text-[#14221B] hover:bg-[#F8F9F7]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.filters.priceAndVol}</span>
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                aria-label="Reset all filters"
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#E3E7E1] p-2 text-[#526058] hover:bg-[#F8F9F7] hover:text-[#14221B]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E3E7E1] pt-4 sm:grid-cols-3">
            <div>
              <label htmlFor="min-price" className="block text-xs font-medium text-[#526058]">
                Min Unit Price
              </label>
              <input
                id="min-price"
                type="number"
                min="0"
                step="0.1"
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  updateFilter('minPrice', e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="e.g. 1.00"
                className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="max-price" className="block text-xs font-medium text-[#526058]">
                Max Unit Price
              </label>
              <input
                id="max-price"
                type="number"
                min="0"
                step="0.1"
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  updateFilter('maxPrice', e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="e.g. 2500"
                className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="min-qty" className="block text-xs font-medium text-[#526058]">
                Minimum Available Volume
              </label>
              <input
                id="min-qty"
                type="number"
                min="0"
                step="100"
                value={filters.minQty ?? ''}
                onChange={(e) =>
                  updateFilter('minQty', e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="e.g. 5000"
                className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Results Header */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#14221B]">
            {t.results.heading}
          </h2>
          <p className="mt-0.5 text-sm text-[#526058] tabular-nums">
            {loading
              ? t.results.loading
              : `${t.results.showingPrefix} ${listings.length} ${t.results.showingSuffix}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWizard}
          className="text-sm font-medium text-[#14532D] hover:underline"
        >
          {t.nav.postOffer}
        </button>
      </div>

      {/* Marketplace Grid / Loading / Error / Empty */}
      {error ? (
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-6 text-sm text-[#991B1B]">
          Unable to load marketplace listings: {error}
        </div>
      ) : loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-[400px] animate-pulse rounded-xl border border-[#E3E7E1] bg-white"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E3E7E1] bg-white p-12 text-center">
          <h3 className="font-display text-lg font-semibold text-[#14221B]">
            No matching wholesale lots found
          </h3>
          <p className="mt-2 text-sm text-[#526058]">
            Adjust your category, origin corridor, or price criteria to view available agricultural
            supply and commercial buy requests.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onOpenWizard}
              className="rounded-lg border border-[#E3E7E1] px-4 py-2 text-sm font-medium text-[#14221B] hover:bg-[#F8F9F7]"
            >
              {t.nav.postOffer}
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="listings-grid"
          className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              language={language}
              displayCurrency={displayCurrency}
              rates={rates}
              onSelect={onSelectListing}
            />
          ))}
        </div>
      )}
    </div>
  );
}
