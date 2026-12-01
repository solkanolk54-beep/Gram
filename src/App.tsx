import { useCallback, useEffect, useState } from 'react';
import type {
  AuthUser,
  Category,
  CurrencyCode,
  ExchangeRates,
  LanguageCode,
  Listing,
  ListingFilters,
  Organization,
  QualityVerification,
  UserRole,
} from './types';
import {
  createDemoSession,
  fetchInquiriesInbox,
  fetchListings,
  fetchOrganizations,
  fetchRatesConfig,
  setAuthToken,
} from './api/client';
import { DEFAULT_EXCHANGE_RATES } from './lib/currency';
import { TRANSLATIONS } from './lib/i18n';
import { Header, type ActiveRoute } from './components/Header';
import { TradeControlsBar } from './components/TradeControlsBar';
import { Footer } from './components/Footer';
import { MarketplaceView } from './components/MarketplaceView';
import { ListingDetailView } from './components/ListingDetailView';
import { QualityVerificationView } from './components/QualityVerificationView';
import { ShipmentTrackerView } from './components/ShipmentTrackerView';
import { InquiriesInboxView } from './components/InquiriesInboxView';
import { PostListingWizard } from './components/PostListingWizard';
import { HowItWorksView } from './components/HowItWorksView';
import { KnowledgeFaqView } from './components/KnowledgeFaqView';
import { QualityPassportModal } from './components/QualityPassportModal';
import { PublicVerifyView } from './components/PublicVerifyView';

const DEFAULT_FILTERS: ListingFilters = {
  category: 'all',
  type: 'all',
  tag: 'all',
  origin: 'all',
  q: '',
  minPrice: undefined,
  maxPrice: undefined,
  minQty: undefined,
  sort: 'newest',
};

function parseVerifyPath(): number | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/verify\/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('offers');
  const [selectedListingId, setSelectedListingId] = useState<number | null>(null);
  const [qualityFocusListingId, setQualityFocusListingId] = useState<number | null>(null);
  const [trackingFocusCode, setTrackingFocusCode] = useState<string | null>(null);
  const [publicVerifyLotId, setPublicVerifyLotId] = useState<number | null>(() =>
    parseVerifyPath(),
  );
  const [wizardOpen, setWizardOpen] = useState(false);

  const [passportTarget, setPassportTarget] = useState<{
    listing: Listing;
    quality: QualityVerification;
  } | null>(null);

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode | 'ORIGINAL'>('ORIGINAL');
  const [rates, setRates] = useState<ExchangeRates>(DEFAULT_EXCHANGE_RATES);
  const [appBaseUrl, setAppBaseUrl] = useState<string>('');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [openInquiriesCount, setOpenInquiriesCount] = useState<number>(0);

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync HTML dir & lang for RTL Arabic support
  useEffect(() => {
    const dir = TRANSLATIONS[language].dir;
    document.documentElement.dir = dir;
    document.documentElement.lang = language;
  }, [language]);

  const switchRole = useCallback(async (role: UserRole) => {
    try {
      const { token, user } = await createDemoSession(role);
      setAuthToken(token);
      setAuthUser(user);
    } catch {
      // Handled gracefully
    }
  }, []);

  const refreshInquiriesCount = useCallback(async () => {
    try {
      const list = await fetchInquiriesInbox();
      setOpenInquiriesCount(list.filter((i) => i.status === 'open').length);
    } catch {
      // Ignore if unauthenticated before session bootstrap completes
    }
  }, []);

  const loadOrganizations = useCallback(async () => {
    try {
      const orgs = await fetchOrganizations();
      setOrganizations(orgs);
    } catch {
      // Non-fatal
    }
  }, []);

  const loadFilteredListings = useCallback(async (currentFilters: ListingFilters) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchListings(currentFilters);
      setListings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load listings');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAllListings = useCallback(async () => {
    try {
      const data = await fetchListings();
      setAllListings(data);
    } catch {
      // Handled by main list error
    }
  }, []);

  // Bootstrap demo session, rates config, and organizations
  useEffect(() => {
    switchRole('seller_producer').then(() => refreshInquiriesCount());
    fetchRatesConfig()
      .then((cfg) => {
        setRates({ USD: 1, EUR: cfg.EUR, DZD: cfg.DZD });
        if (cfg.appBaseUrl) setAppBaseUrl(cfg.appBaseUrl);
      })
      .catch(() => {});
    loadOrganizations();
    loadAllListings();
  }, [switchRole, refreshInquiriesCount, loadOrganizations, loadAllListings]);

  useEffect(() => {
    loadFilteredListings(filters);
  }, [filters, loadFilteredListings]);

  const handleNavigate = (route: ActiveRoute) => {
    setPublicVerifyLotId(null);
    if (window.location.pathname.startsWith('/verify/')) {
      window.history.pushState({}, '', '/');
    }
    setActiveRoute(route);
    setSelectedListingId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPublicVerify = (lotId: number) => {
    window.history.pushState({}, '', `/verify/${lotId}`);
    setPublicVerifyLotId(lotId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackShipment = (trackingCode: string) => {
    setPublicVerifyLotId(null);
    setTrackingFocusCode(trackingCode);
    setSelectedListingId(null);
    setActiveRoute('shipments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryFromFooter = (cat: Category) => {
    setPublicVerifyLotId(null);
    setFilters({ ...DEFAULT_FILTERS, category: cat });
    setActiveRoute('offers');
    setSelectedListingId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRefreshAfterWrite = async () => {
    await Promise.all([
      loadFilteredListings(filters),
      loadAllListings(),
      refreshInquiriesCount(),
    ]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9F7] text-[#14221B]">
      <Header
        activeRoute={activeRoute}
        language={language}
        onNavigate={handleNavigate}
        onOpenWizard={() => setWizardOpen(true)}
      />

      <TradeControlsBar
        language={language}
        onLanguageChange={setLanguage}
        displayCurrency={displayCurrency}
        onCurrencyChange={setDisplayCurrency}
        rates={rates}
        onRatesChange={setRates}
        authUser={authUser}
        onRoleChange={async (role) => {
          await switchRole(role);
          await refreshInquiriesCount();
        }}
        onOpenInquiries={() => handleNavigate('inquiries')}
        openInquiriesCount={openInquiriesCount}
      />

      <main className="flex-1">
        {publicVerifyLotId !== null ? (
          <PublicVerifyView
            lotId={publicVerifyLotId}
            onBackToMarketplace={() => handleNavigate('offers')}
          />
        ) : activeRoute === 'offers' && selectedListingId !== null ? (
          <ListingDetailView
            listingId={selectedListingId}
            organizations={organizations}
            authUser={authUser}
            language={language}
            displayCurrency={displayCurrency}
            rates={rates}
            onBack={() => setSelectedListingId(null)}
            onOpenQuality={(id) => {
              setQualityFocusListingId(id);
              setSelectedListingId(null);
              setActiveRoute('quality');
            }}
            onOpenPassport={(listing, quality) => setPassportTarget({ listing, quality })}
            onTrackShipment={handleTrackShipment}
          />
        ) : activeRoute === 'offers' ? (
          <MarketplaceView
            listings={listings}
            loading={loading}
            error={error}
            filters={filters}
            language={language}
            displayCurrency={displayCurrency}
            rates={rates}
            onFiltersChange={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onSelectListing={(listing) => {
              setSelectedListingId(listing.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={handleNavigate}
            onOpenWizard={() => setWizardOpen(true)}
          />
        ) : activeRoute === 'quality' ? (
          <QualityVerificationView
            listings={allListings.length > 0 ? allListings : listings}
            authUser={authUser}
            language={language}
            initialSelectedListingId={qualityFocusListingId}
            onRefreshListings={handleRefreshAfterWrite}
            onOpenPassport={(listing, quality) => setPassportTarget({ listing, quality })}
          />
        ) : activeRoute === 'shipments' ? (
          <ShipmentTrackerView
            authUser={authUser}
            language={language}
            initialTrackingCode={trackingFocusCode}
          />
        ) : activeRoute === 'inquiries' ? (
          <InquiriesInboxView
            authUser={authUser}
            organizations={organizations}
            displayCurrency={displayCurrency}
            rates={rates}
            onTrackShipment={handleTrackShipment}
            onRefreshOrgs={loadOrganizations}
          />
        ) : activeRoute === 'how-it-works' ? (
          <HowItWorksView
            onNavigate={handleNavigate}
            onOpenWizard={() => setWizardOpen(true)}
          />
        ) : (
          <KnowledgeFaqView />
        )}
      </main>

      <div className="no-print">
        <Footer
          onNavigate={handleNavigate}
          onSelectCategory={handleSelectCategoryFromFooter}
        />
      </div>

      {wizardOpen && (
        <PostListingWizard
          organizations={organizations}
          authUser={authUser}
          onClose={() => setWizardOpen(false)}
          onCreated={handleRefreshAfterWrite}
        />
      )}

      {passportTarget && (
        <QualityPassportModal
          listing={passportTarget.listing}
          quality={passportTarget.quality}
          language={language}
          appBaseUrl={appBaseUrl}
          onClose={() => setPassportTarget(null)}
          onOpenPublicVerify={handleOpenPublicVerify}
        />
      )}
    </div>
  );
}
