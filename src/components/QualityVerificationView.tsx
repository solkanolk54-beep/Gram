import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, FileBadge2, FileCheck2, Search } from 'lucide-react';
import type {
  AuthUser,
  CommoditySpecs,
  LanguageCode,
  Listing,
  QualityVerification,
  VerificationStatus,
} from '../types';
import { updateQualityVerification } from '../api/client';
import {
  CATEGORY_LABELS,
  canApproveQualityStatus,
  canEditQualitySpecs,
} from '../lib/marketplace';
import { TRANSLATIONS } from '../lib/i18n';

interface QualityVerificationViewProps {
  listings: Listing[];
  authUser: AuthUser | null;
  language: LanguageCode;
  initialSelectedListingId?: number | null;
  onRefreshListings: () => Promise<void>;
  onOpenPassport: (listing: Listing, quality: QualityVerification) => void;
}

const CERT_OPTIONS = [
  'Phytosanitary Certificate',
  'EUR.1 Origin',
  'GlobalGAP',
  'ISO 22000',
  'HACCP',
  'Organic Cert',
  'MRL Pesticide Test',
  'Aflatoxin Lab',
];

export function QualityVerificationView({
  listings,
  authUser,
  language,
  initialSelectedListingId,
  onRefreshListings,
  onOpenPassport,
}: QualityVerificationViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number>(
    initialSelectedListingId ?? listings[0]?.id ?? 0,
  );
  const t = TRANSLATIONS[language];

  // Form fields for selected lot
  const [inspector, setInspector] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [gradeSpec, setGradeSpec] = useState('');
  const [packagingSpec, setPackagingSpec] = useState('');
  const [storageTemp, setStorageTemp] = useState('');
  const [moistureBrix, setMoistureBrix] = useState('');
  const [certTags, setCertTags] = useState<string[]>([]);
  const [commoditySpecs, setCommoditySpecs] = useState<CommoditySpecs>({});
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedListingId) {
      setSelectedId(initialSelectedListingId);
    } else if (!selectedId && listings.length > 0) {
      setSelectedId(listings[0].id);
    }
  }, [initialSelectedListingId, listings]);

  const filteredLots = listings.filter((item) => {
    const qvStatus = item.quality_verification?.verification_status ?? 'unverified';
    if (statusFilter !== 'all' && qvStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${item.title} ${item.variety} ${item.origin_location}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeLot =
    listings.find((l) => l.id === selectedId) ?? filteredLots[0] ?? listings[0];

  useEffect(() => {
    if (!activeLot?.quality_verification) return;
    const qv = activeLot.quality_verification;
    setInspector(qv.inspector_or_source);
    setHarvestDate(qv.harvest_date);
    setGradeSpec(qv.grade_spec);
    setPackagingSpec(qv.packaging_spec);
    setStorageTemp(qv.storage_temp_c);
    setMoistureBrix(qv.moisture_or_brix);
    setCertTags(qv.cert_tags);
    setCommoditySpecs(qv.commodity_specs ?? {});
    setVerificationStatus(qv.verification_status);
    setNotes(qv.notes);
    setFeedback(null);
    setError(null);
  }, [activeLot?.id]);

  const toggleCert = (cert: string) => {
    setCertTags((prev) =>
      prev.includes(cert) ? prev.filter((c) => c !== cert) : [...prev, cert],
    );
  };

  const updateCommoditySpec = (key: keyof CommoditySpecs, value: string) => {
    setCommoditySpecs((prev) => ({ ...prev, [key]: value }));
  };

  const canEdit =
    activeLot && authUser
      ? canEditQualitySpecs(authUser.role, authUser.org_id, activeLot.org_id)
      : false;
  const canApprove = authUser ? canApproveQualityStatus(authUser.role) : false;

  const handleSaveAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLot || !canEdit) return;
    setSaving(true);
    setFeedback(null);
    setError(null);

    try {
      await updateQualityVerification(activeLot.id, {
        inspector_or_source: inspector,
        harvest_date: harvestDate,
        grade_spec: gradeSpec,
        packaging_spec: packagingSpec,
        storage_temp_c: storageTemp,
        moisture_or_brix: moistureBrix,
        cert_tags: certTags,
        commodity_specs: commoditySpecs,
        verification_status: verificationStatus,
        notes,
      });
      await onRefreshListings();
      setFeedback(`Quality compliance profile updated for Lot #${activeLot.id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save quality update');
    } finally {
      setSaving(false);
    }
  };

  const verifiedCount = listings.filter(
    (l) => l.quality_verification?.verification_status === 'verified',
  ).length;
  const pendingCount = listings.filter(
    (l) => l.quality_verification?.verification_status === 'pending',
  ).length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E7E1] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#14532D]">Compliance & Inspection Desk</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
            {t.nav.quality}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526058]">
            Audit harvest dates, commodity-specific lab assays, cold-chain regimes, and generate
            QR-verifiable Quality Passports.
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <div className="text-xs text-[#526058]">Verified Lots</div>
            <div className="font-mono text-lg font-semibold text-[#15803D] tabular-nums">
              {verifiedCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#526058]">Pending Inspection</div>
            <div className="font-mono text-lg font-semibold text-[#B45309] tabular-nums">
              {pendingCount}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Pane: Filterable Lot Registry */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E3E7E1] bg-white p-4">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F4F0] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'verified', label: 'Verified' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'unverified', label: 'Self-Declared' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#14221B] shadow-xs'
                      : 'text-[#526058] hover:text-[#14221B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative mt-3">
              <label htmlFor="quality-search" className="sr-only">
                Search lots for inspection
              </label>
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526058]"
                aria-hidden="true"
              />
              <input
                id="quality-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by crop, variety, or region..."
                className="w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] py-2 ps-9 pe-3 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 divide-y divide-[#E3E7E1]">
              {filteredLots.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#526058]">
                  No lots match this inspection status.
                </p>
              ) : (
                filteredLots.map((lot) => {
                  const status = lot.quality_verification?.verification_status ?? 'unverified';
                  const isSelected = activeLot?.id === lot.id;
                  return (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => setSelectedId(lot.id)}
                      className={`flex w-full items-start justify-between gap-3 px-3 py-3.5 text-start transition-colors ${
                        isSelected ? 'bg-[#F1F4F0]' : 'hover:bg-[#F8F9F7]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-[#526058]">
                          Lot #{lot.id} · {CATEGORY_LABELS[lot.category]} · {lot.origin_location}
                        </div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-[#14221B]">
                          {lot.title}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          status === 'verified'
                            ? 'text-[#15803D]'
                            : status === 'pending'
                              ? 'text-[#B45309]'
                              : 'text-[#526058]'
                        }`}
                      >
                        {status === 'verified'
                          ? 'Verified'
                          : status === 'pending'
                            ? 'Pending'
                            : 'Self-Declared'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Pane: Inspection Profile Editor & Commodity-Specific Parameters */}
        <div className="lg:col-span-7">
          {activeLot && activeLot.quality_verification ? (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3E7E1] pb-5">
                  <div>
                    <div className="text-xs text-[#526058]">
                      Lot #{activeLot.id} · {activeLot.variety} · {activeLot.organization?.name}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#14221B]">
                      {activeLot.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        verificationStatus === 'verified'
                          ? 'text-[#15803D]'
                          : verificationStatus === 'pending'
                            ? 'text-[#B45309]'
                            : 'text-[#526058]'
                      }`}
                    >
                      {verificationStatus === 'verified' ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Clock className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{t.verification[verificationStatus]}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenPassport(activeLot, activeLot.quality_verification!)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#14532D] bg-[#F1F4F0] px-3 py-1.5 text-xs font-medium text-[#14532D] hover:bg-[#E3EAE1]"
                    >
                      <FileBadge2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.passport.generateBtn}</span>
                    </button>
                  </div>
                </div>

                {!canEdit && (
                  <div className="mt-4 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-3 text-xs text-[#526058]">
                    Read-only view for role <strong>{authUser?.role}</strong>. Switch to{' '}
                    <strong>Quality Inspector</strong> or <strong>Admin & Logistics</strong> to
                    audit and approve lots.
                  </div>
                )}

                <form onSubmit={handleSaveAudit} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="qv-status"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Verification Status
                      </label>
                      <select
                        id="qv-status"
                        disabled={!canEdit || !canApprove}
                        value={verificationStatus}
                        onChange={(e) =>
                          setVerificationStatus(e.target.value as VerificationStatus)
                        }
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm font-medium text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      >
                        <option value="verified">Verified (Lab / Inspector Approved)</option>
                        <option value="pending">Pending Inspection</option>
                        <option value="unverified">Self-Declared (Unverified)</option>
                      </select>
                      {canEdit && !canApprove && (
                        <p className="mt-1 text-[11px] text-[#526058]">
                          Only Quality Inspectors or Admins can approve Verified status.
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="qv-inspector"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Inspector or Laboratory Source
                      </label>
                      <input
                        id="qv-inspector"
                        type="text"
                        disabled={!canEdit}
                        value={inspector}
                        onChange={(e) => setInspector(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="qv-harvest"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Harvest / Production Date
                      </label>
                      <input
                        id="qv-harvest"
                        type="text"
                        disabled={!canEdit}
                        value={harvestDate}
                        onChange={(e) => setHarvestDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="qv-temp"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Storage Regime (Cold Chain / Ambient)
                      </label>
                      <input
                        id="qv-temp"
                        type="text"
                        disabled={!canEdit}
                        value={storageTemp}
                        onChange={(e) => setStorageTemp(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="qv-grade"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Calibration / Size Grade
                      </label>
                      <input
                        id="qv-grade"
                        type="text"
                        disabled={!canEdit}
                        value={gradeSpec}
                        onChange={(e) => setGradeSpec(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="qv-brix"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Moisture / Brix / Acidity Summary
                      </label>
                      <input
                        id="qv-brix"
                        type="text"
                        disabled={!canEdit}
                        value={moistureBrix}
                        onChange={(e) => setMoistureBrix(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Dynamic Commodity-Specific Technical Parameters */}
                  <div className="border-t border-[#E3E7E1] pt-5">
                    <h3 className="font-display text-xs font-semibold text-[#14221B]">
                      Commodity-Specific Technical Parameters ({CATEGORY_LABELS[activeLot.category]})
                    </h3>

                    {activeLot.category === 'other' && (
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="spec-acidity" className="block text-xs text-[#526058]">
                            Acidity % (e.g. &lt;= 0.8% Extra Virgin)
                          </label>
                          <input
                            id="spec-acidity"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.acidity_pct ?? ''}
                            onChange={(e) => updateCommoditySpec('acidity_pct', e.target.value)}
                            placeholder="0.29%"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-peroxide" className="block text-xs text-[#526058]">
                            Peroxide Value
                          </label>
                          <input
                            id="spec-peroxide"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.peroxide_value ?? ''}
                            onChange={(e) => updateCommoditySpec('peroxide_value', e.target.value)}
                            placeholder="6.4 meq O2/kg"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-press" className="block text-xs text-[#526058]">
                            Harvest Press Method
                          </label>
                          <input
                            id="spec-press"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.press_method ?? ''}
                            onChange={(e) => updateCommoditySpec('press_method', e.target.value)}
                            placeholder="Cold Pressed (< 24°C)"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-cultivar" className="block text-xs text-[#526058]">
                            Cultivar (e.g. Chemlal, Sigoise)
                          </label>
                          <input
                            id="spec-cultivar"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.cultivar ?? ''}
                            onChange={(e) => updateCommoditySpec('cultivar', e.target.value)}
                            placeholder="Chemlal & Azeradj"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B]"
                          />
                        </div>
                      </div>
                    )}

                    {(activeLot.category === 'fruit' || activeLot.category === 'vegetables') && (
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="spec-cal" className="block text-xs text-[#526058]">
                            Calibration / Size (mm or count/box)
                          </label>
                          <input
                            id="spec-cal"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.calibration_size ?? ''}
                            onChange={(e) =>
                              updateCommoditySpec('calibration_size', e.target.value)
                            }
                            placeholder="58–66 mm"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-brix" className="block text-xs text-[#526058]">
                            Brix Sugar Level
                          </label>
                          <input
                            id="spec-brix"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.brix_level ?? ''}
                            onChange={(e) => updateCommoditySpec('brix_level', e.target.value)}
                            placeholder="11.4° Brix"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-moist" className="block text-xs text-[#526058]">
                            Moisture %
                          </label>
                          <input
                            id="spec-moist"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.moisture_pct ?? ''}
                            onChange={(e) => updateCommoditySpec('moisture_pct', e.target.value)}
                            placeholder="18.5%"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-phyto" className="block text-xs text-[#526058]">
                            Phytosanitary Certificate Ref.
                          </label>
                          <input
                            id="spec-phyto"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.phyto_cert_ref ?? ''}
                            onChange={(e) => updateCommoditySpec('phyto_cert_ref', e.target.value)}
                            placeholder="INPV-DZ-2026-4410"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                      </div>
                    )}

                    {activeLot.category === 'preserves' && (
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="spec-weight" className="block text-xs text-[#526058]">
                            Net Weight
                          </label>
                          <input
                            id="spec-weight"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.net_weight ?? ''}
                            onChange={(e) => updateCommoditySpec('net_weight', e.target.value)}
                            placeholder="220 kg / drum"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-pkgtype" className="block text-xs text-[#526058]">
                            Packaging Type (Glass Jar, Tin, Aseptic Drum)
                          </label>
                          <input
                            id="spec-pkgtype"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.packaging_type ?? ''}
                            onChange={(e) => updateCommoditySpec('packaging_type', e.target.value)}
                            placeholder="Aseptic Steel Drum"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-expiry" className="block text-xs text-[#526058]">
                            Shelf Life / Expiry Date
                          </label>
                          <input
                            id="spec-expiry"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.shelf_life_expiry ?? ''}
                            onChange={(e) =>
                              updateCommoditySpec('shelf_life_expiry', e.target.value)
                            }
                            placeholder="2028-09-25"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                        <div>
                          <label htmlFor="spec-batch" className="block text-xs text-[#526058]">
                            Batch Code
                          </label>
                          <input
                            id="spec-batch"
                            type="text"
                            disabled={!canEdit}
                            value={commoditySpecs.batch_code ?? ''}
                            onChange={(e) => updateCommoditySpec('batch_code', e.target.value)}
                            placeholder="ML-TOM-2026-094"
                            className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="qv-packaging"
                      className="block text-xs font-medium text-[#526058]"
                    >
                      Packaging Format (Crates, Bins, Pallets, Bulk)
                    </label>
                    <input
                      id="qv-packaging"
                      type="text"
                      disabled={!canEdit}
                      value={packagingSpec}
                      onChange={(e) => setPackagingSpec(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Inspection Checklist */}
                  <div>
                    <span className="block text-xs font-medium text-[#526058]">
                      Verified Documentation & Compliance Checklist
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {CERT_OPTIONS.map((cert) => {
                        const checked = certTags.includes(cert);
                        return (
                          <label
                            key={cert}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                              checked
                                ? 'border-[#14532D] bg-[#F1F4F0] text-[#14221B]'
                                : 'border-[#E3E7E1] bg-white text-[#526058]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={!canEdit}
                              checked={checked}
                              onChange={() => toggleCert(cert)}
                              className="h-4 w-4 accent-[#14532D]"
                            />
                            <span>{cert}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="qv-notes" className="block text-xs font-medium text-[#526058]">
                      Inspection Findings & Audit Notes
                    </label>
                    <textarea
                      id="qv-notes"
                      rows={3}
                      disabled={!canEdit}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-65 focus:border-[#14532D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                      {error}
                    </div>
                  )}

                  {feedback && (
                    <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#15803D]">
                      {feedback}
                    </div>
                  )}

                  {canEdit && (
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
                      >
                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                        <span>{saving ? 'Saving Audit...' : 'Save Quality Verification'}</span>
                      </button>
                    </div>
                  )}
                </form>
              </section>

              {/* Inspection Audit Log */}
              <section className="rounded-xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#14221B]">
                    Compliance Audit Log
                  </h3>
                </div>

                <ul className="mt-4 divide-y divide-[#E3E7E1]">
                  {(activeLot.quality_verification?.audit_log ?? []).map((entry, idx) => (
                    <li key={idx} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#14221B]">
                          {entry.action} · {entry.actor}
                        </span>
                        <span className="font-mono text-[#526058] tabular-nums">
                          {new Date(entry.timestamp).toLocaleString('en-GB', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#526058]">{entry.notes}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
