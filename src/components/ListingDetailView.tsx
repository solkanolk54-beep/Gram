import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileBadge2,
  MapPin,
  ShieldCheck,
  Thermometer,
  Truck,
} from 'lucide-react';
import type {
  AuthUser,
  CurrencyCode,
  ExchangeRates,
  LanguageCode,
  Listing,
  ListingDetail,
  Organization,
  QualityVerification,
} from '../types';
import {
  acceptInquiryAndCreateShipment,
  createInquiry,
  fetchListingDetail,
} from '../api/client';
import {
  CATEGORY_IMAGES,
  canAcceptInquiry,
  formatCurrency,
  formatQuantity,
  validateInquiryInput,
} from '../lib/marketplace';
import { formatDisplayPrice } from '../lib/currency';
import { TRANSLATIONS } from '../lib/i18n';

interface ListingDetailViewProps {
  listingId: number;
  organizations: Organization[];
  authUser: AuthUser | null;
  language: LanguageCode;
  displayCurrency: CurrencyCode | 'ORIGINAL';
  rates: ExchangeRates;
  onBack: () => void;
  onOpenQuality: (listingId: number) => void;
  onOpenPassport: (listing: Listing, quality: QualityVerification) => void;
  onTrackShipment: (trackingCode: string) => void;
}

export function ListingDetailView({
  listingId,
  organizations,
  authUser,
  language,
  displayCurrency,
  rates,
  onBack,
  onOpenQuality,
  onOpenPassport,
  onTrackShipment,
}: ListingDetailViewProps) {
  const [detail, setDetail] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  const [senderOrgId, setSenderOrgId] = useState<number>(
    authUser?.org_id ?? organizations[5]?.id ?? organizations[0]?.id ?? 1,
  );
  const [offeredPrice, setOfferedPrice] = useState<string>('');
  const [requestedQty, setRequestedQty] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  useEffect(() => {
    if (authUser?.org_id) {
      setSenderOrgId(authUser.org_id);
    }
  }, [authUser?.org_id]);

  const loadDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchListingDetail(listingId);
      setDetail(data);
      setOfferedPrice(String(data.price_amount));
      setRequestedQty(String(data.min_quantity));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load listing details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [listingId]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;

    const payload = {
      sender_org_id: senderOrgId,
      offered_price: Number(offeredPrice),
      requested_quantity: Number(requestedQty),
      message: message.trim(),
    };

    const validation = validateInquiryInput(payload, detail.min_quantity);
    if (Object.keys(validation).length > 0) {
      setFormErrors(validation);
      return;
    }

    setFormErrors({});
    setSubmitting(true);
    setSubmitSuccess(null);

    try {
      await createInquiry(detail.id, payload);
      setMessage('');
      setSubmitSuccess('Commercial inquiry recorded and dispatched to counterparty.');
      await loadDetail();
    } catch (err) {
      setFormErrors({
        submit: err instanceof Error ? err.message : 'Failed to submit inquiry',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (inquiryId: number) => {
    setAcceptingId(inquiryId);
    setFormErrors({});
    try {
      const res = await acceptInquiryAndCreateShipment(inquiryId);
      setSubmitSuccess(
        `Offer accepted! Shipment ${res.tracking_code} created with Order Confirmed.`,
      );
      await loadDetail();
    } catch (err) {
      setFormErrors({
        submit: err instanceof Error ? err.message : 'Unable to accept offer',
      });
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-[#E3E7E1] bg-white" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#14532D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>Back to Marketplace</span>
        </button>
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-6 text-sm text-[#991B1B]">
          {error || 'Listing not found'}
        </div>
      </div>
    );
  }

  const isWanted = detail.type === 'wanted';
  const qv = detail.quality_verification;
  const specs = qv.commodity_specs ?? {};
  const imageSrc = detail.image_url || CATEGORY_IMAGES[detail.category];
  const priceDisplay = formatDisplayPrice(
    detail.price_amount,
    detail.currency,
    displayCurrency,
    rates,
    detail.unit,
  );
  const canAcceptThisLot =
    authUser !== null && canAcceptInquiry(authUser.role, authUser.org_id, detail.org_id);
  const canSendInquiry =
    authUser === null || authUser.role !== 'quality_inspector';

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#526058] hover:text-[#14221B]"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        <span>Back to Active Offers</span>
      </button>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-8 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#E3E7E1] bg-white">
            <div className="aspect-[16/10] w-full bg-[#F1F4F0]">
              <img
                src={imageSrc}
                alt={detail.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526058]">
                <span>
                  {t.categories[detail.category]} · Lot #{detail.id} · {detail.variety}
                </span>
                <span
                  className={`font-semibold ${
                    isWanted ? 'text-[#9A3412]' : 'text-[#14532D]'
                  }`}
                >
                  {isWanted ? t.filters.wanted : t.filters.forSale}
                </span>
              </div>

              <h1 className="mt-3 text-balance font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
                {detail.title}
              </h1>

              <p className="mt-4 text-sm leading-relaxed text-[#526058]">
                {detail.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E3E7E1] pt-6 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-[#526058]">Origin Region</div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#14221B]">
                    <MapPin className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                    <span>{detail.origin_location}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#526058]">Target Destination</div>
                  <div className="mt-1 text-sm font-medium text-[#14221B]">
                    {detail.destination_location}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#526058]">Commercial Terms</div>
                  <div className="mt-1 text-sm font-medium text-[#14221B]">
                    {detail.commercial_terms}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quality Verification Summary Card + Passport Button */}
          <section className="rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#14221B]">
                  Quality & Compliance Profile
                </h2>
                <p className="mt-1 text-xs text-[#526058]">
                  Inspector / Source: {qv.inspector_or_source}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    qv.verification_status === 'verified'
                      ? 'text-[#15803D]'
                      : qv.verification_status === 'pending'
                        ? 'text-[#B45309]'
                        : 'text-[#526058]'
                  }`}
                >
                  {qv.verification_status === 'verified' ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{t.verification[qv.verification_status]}</span>
                </span>

                <button
                  type="button"
                  onClick={() => onOpenPassport(detail, qv)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F3F22]"
                >
                  <FileBadge2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.passport.generateBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuality(detail.id)}
                  className="rounded-lg border border-[#E3E7E1] px-3 py-1.5 text-xs font-medium text-[#14221B] hover:bg-[#F8F9F7]"
                >
                  Open Quality Audit
                </button>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E3E7E1] pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#526058]">Harvest / Production Date</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#14221B] tabular-nums">
                  {qv.harvest_date || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#526058]">Calibration & Grade</dt>
                <dd className="mt-1 text-sm font-medium text-[#14221B]">{qv.grade_spec}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526058]">Packaging Format</dt>
                <dd className="mt-1 text-sm font-medium text-[#14221B]">{qv.packaging_spec}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526058]">Storage Regime</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#14221B]">
                  <Thermometer className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                  <span>{qv.storage_temp_c}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#526058]">Lab Metrics (Moisture / Brix / Acidity)</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#14221B] tabular-nums">
                  {qv.moisture_or_brix}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#526058]">Certifications & Documents</dt>
                <dd className="mt-1 text-sm font-medium text-[#14221B]">
                  {qv.cert_tags.length > 0 ? qv.cert_tags.join(' · ') : 'Standard Origin Docs'}
                </dd>
              </div>
            </dl>

            {Object.values(specs).some(Boolean) && (
              <div className="mt-5 border-t border-[#E3E7E1] pt-4">
                <div className="text-xs font-semibold text-[#14221B]">
                  Commodity-Specific Technical Parameters
                </div>
                <dl className="mt-2.5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  {Object.entries(specs)
                    .filter(([, val]) => Boolean(val))
                    .map(([key, val]) => (
                      <div key={key}>
                        <dt className="text-[#526058]">{key.replace(/_/g, ' ')}</dt>
                        <dd className="mt-0.5 font-mono font-medium text-[#14221B]">{val}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            )}

            {qv.notes && (
              <p className="mt-5 border-t border-[#E3E7E1] pt-4 text-xs leading-relaxed text-[#526058]">
                Inspection Note: {qv.notes}
              </p>
            )}
          </section>

          {/* Counterparty Organization Card */}
          <section className="rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F1F4F0] text-[#14532D]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#14221B]">
                    {detail.organization.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#526058]">
                    {detail.organization.org_type.charAt(0).toUpperCase() +
                      detail.organization.org_type.slice(1)}{' '}
                    · {detail.organization.region_country}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  detail.organization.verification_status === 'verified'
                    ? 'text-[#15803D]'
                    : 'text-[#B45309]'
                }`}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {detail.organization.verification_status === 'verified'
                    ? 'Verified Exporter / Farm'
                    : 'Pending Org Verification'}
                </span>
              </span>
            </div>
            <p className="mt-4 text-xs text-[#526058]">
              Trade Desk Contact: {detail.organization.contact_info}
            </p>
          </section>
        </div>

        {/* Right Column: Contiguous Trade Quote & Inquiry Module */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-6">
            <section className="rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
              <div className="border-b border-[#E3E7E1] pb-5">
                <div className="text-xs font-medium text-[#526058]">
                  {isWanted ? t.card.targetPrice : t.card.unitPrice}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14221B] tabular-nums">
                  {priceDisplay.primary}
                </div>
                {priceDisplay.secondary && (
                  <div className="mt-0.5 font-mono text-xs text-[#526058] tabular-nums">
                    Base listing price: {priceDisplay.secondary}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-[#526058]">
                      {isWanted ? t.card.requiredVol : t.card.availableVol}
                    </div>
                    <div className="mt-0.5 font-mono font-semibold text-[#14221B] tabular-nums">
                      {formatQuantity(detail.available_quantity, detail.unit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#526058]">Minimum Order</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#14221B] tabular-nums">
                      {formatQuantity(detail.min_quantity, detail.unit)}
                    </div>
                  </div>
                </div>
              </div>

              {canSendInquiry ? (
                <form onSubmit={handleInquirySubmit} className="mt-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-[#14221B]">
                    {isWanted ? 'Submit Supply Proposal' : 'Request Commercial Quote'}
                  </h3>

                  <div>
                    <label
                      htmlFor="inquiry-org"
                      className="block text-xs font-medium text-[#526058]"
                    >
                      Your Organization
                    </label>
                    <select
                      id="inquiry-org"
                      value={senderOrgId}
                      disabled={Boolean(authUser?.org_id && authUser.role !== 'admin_logistics')}
                      onChange={(e) => setSenderOrgId(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-80 focus:border-[#14532D] focus:bg-white focus:outline-none"
                    >
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name} ({org.region_country})
                        </option>
                      ))}
                    </select>
                    {formErrors.sender_org_id && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.sender_org_id}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="inquiry-price"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Offered Price ({detail.currency}/{detail.unit})
                      </label>
                      <input
                        id="inquiry-price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={offeredPrice}
                        onChange={(e) => setOfferedPrice(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                      {formErrors.offered_price && (
                        <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.offered_price}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="inquiry-qty"
                        className="block text-xs font-medium text-[#526058]"
                      >
                        Quantity ({detail.unit})
                      </label>
                      <input
                        id="inquiry-qty"
                        type="number"
                        min="1"
                        value={requestedQty}
                        onChange={(e) => setRequestedQty(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                      />
                      {formErrors.requested_quantity && (
                        <p className="mt-1 text-xs text-[#B91C1C]">
                          {formErrors.requested_quantity}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-message"
                      className="block text-xs font-medium text-[#526058]"
                    >
                      Delivery Schedule, Payment & Inspection Terms
                    </label>
                    <textarea
                      id="inquiry-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Specify preferred loading port, packaging format, or inspection requirements..."
                      className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] placeholder:text-[#526058] focus:border-[#14532D] focus:bg-white focus:outline-none"
                    />
                    {formErrors.message && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.message}</p>
                    )}
                  </div>

                  {formErrors.submit && (
                    <p className="text-xs text-[#B91C1C]">{formErrors.submit}</p>
                  )}

                  {submitSuccess && (
                    <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#15803D]">
                      {submitSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F3F22] disabled:opacity-60"
                  >
                    {submitting
                      ? 'Submitting Inquiry...'
                      : isWanted
                        ? 'Submit Supply Proposal'
                        : 'Send Trade Inquiry'}
                  </button>
                </form>
              ) : (
                <div className="mt-6 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-4 text-xs text-[#526058]">
                  Active role is <strong>Quality Inspector</strong>. Switch to Buyer / Importer or
                  Seller / Producer to submit commercial quotes.
                </div>
              )}

              {/* Submitted Inquiries History + Accept Offer & Create Shipment */}
              <div className="mt-6 border-t border-[#E3E7E1] pt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#14221B]">
                    Recorded Trade Inquiries
                  </h4>
                  <span className="font-mono text-xs text-[#526058] tabular-nums">
                    {detail.inquiries.length} total
                  </span>
                </div>

                {detail.inquiries.length === 0 ? (
                  <p className="mt-2 text-xs text-[#526058]">
                    No commercial inquiries logged yet for this lot.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#E3E7E1]">
                    {detail.inquiries.map((inq) => (
                      <li key={inq.id} className="py-3 first:pt-1 last:pb-0 text-xs">
                        <div className="flex items-center justify-between gap-2 font-medium text-[#14221B]">
                          <span>{inq.sender_org_name}</span>
                          <span className="font-mono tabular-nums">
                            {formatCurrency(inq.offered_price, detail.currency, detail.unit)} ·{' '}
                            {formatQuantity(inq.requested_quantity, detail.unit)}
                          </span>
                        </div>
                        <p className="mt-1 text-[#526058]">{inq.message}</p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              inq.status === 'accepted' ? 'text-[#15803D]' : 'text-[#526058]'
                            }`}
                          >
                            {inq.status === 'accepted' ? 'Accepted' : 'Open Offer'}
                          </span>

                          {inq.status === 'accepted' && inq.tracking_code ? (
                            <button
                              type="button"
                              onClick={() => onTrackShipment(inq.tracking_code!)}
                              className="inline-flex items-center gap-1 font-mono font-semibold text-[#14532D] hover:underline"
                            >
                              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Track {inq.tracking_code}</span>
                            </button>
                          ) : (
                            canAcceptThisLot && (
                              <button
                                type="button"
                                disabled={acceptingId === inq.id}
                                onClick={() => handleAccept(inq.id)}
                                className="rounded-md bg-[#14532D] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
                              >
                                {acceptingId === inq.id
                                  ? 'Creating Shipment...'
                                  : 'Accept Offer & Create Shipment'}
                              </button>
                            )
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
