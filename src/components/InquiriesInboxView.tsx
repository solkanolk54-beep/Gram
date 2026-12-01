import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Truck } from 'lucide-react';
import type {
  AuthUser,
  CurrencyCode,
  ExchangeRates,
  InquiriesInboxItem,
  Organization,
  VerificationStatus,
} from '../types';
import {
  acceptInquiryAndCreateShipment,
  fetchInquiriesInbox,
  verifyOrganization,
} from '../api/client';
import { canAcceptInquiry, canVerifyOrganizations, formatQuantity } from '../lib/marketplace';
import { formatDisplayPrice } from '../lib/currency';

interface InquiriesInboxViewProps {
  authUser: AuthUser | null;
  organizations: Organization[];
  displayCurrency: CurrencyCode | 'ORIGINAL';
  rates: ExchangeRates;
  onTrackShipment: (trackingCode: string) => void;
  onRefreshOrgs: () => Promise<void>;
}

export function InquiriesInboxView({
  authUser,
  organizations,
  displayCurrency,
  rates,
  onTrackShipment,
  onRefreshOrgs,
}: InquiriesInboxViewProps) {
  const [inquiries, setInquiries] = useState<InquiriesInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [acceptedBanner, setAcceptedBanner] = useState<{
    trackingCode: string;
    title: string;
  } | null>(null);
  const [orgBusyId, setOrgBusyId] = useState<number | null>(null);

  const loadInbox = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchInquiriesInbox();
      setInquiries(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, [authUser?.role, authUser?.org_id]);

  const handleAcceptOffer = async (item: InquiriesInboxItem) => {
    setBusyId(item.id);
    setError(null);
    setAcceptedBanner(null);
    try {
      const res = await acceptInquiryAndCreateShipment(item.id);
      setAcceptedBanner({
        trackingCode: res.tracking_code,
        title: item.listing_title,
      });
      await loadInbox();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept inquiry');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleOrgVerify = async (org: Organization) => {
    setOrgBusyId(org.id);
    setError(null);
    try {
      const nextStatus: VerificationStatus =
        org.verification_status === 'verified' ? 'pending' : 'verified';
      await verifyOrganization(org.id, nextStatus);
      await onRefreshOrgs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update organization status');
    } finally {
      setOrgBusyId(null);
    }
  };

  const isAdmin = authUser ? canVerifyOrganizations(authUser.role) : false;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E3E7E1] pb-6">
        <p className="text-xs font-medium text-[#14532D]">
          End-to-End Commercial Negotiation & Dispatch
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
          Trade Inquiries & Order Acceptance
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#526058]">
          Review buyer offers against active wholesale lots. Accepting an offer automatically
          generates a corridor shipment record and initializes the Order Confirmed milestone.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {acceptedBanner && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#15803D]">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Offer accepted for {acceptedBanner.title}. Shipment{' '}
              <strong className="font-mono">{acceptedBanner.trackingCode}</strong> initialized with
              Order Confirmed.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onTrackShipment(acceptedBanner.trackingCode)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0F3F22]"
          >
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Track {acceptedBanner.trackingCode}</span>
          </button>
        </div>
      )}

      {/* Inquiries Table */}
      <section className="mt-6 rounded-xl border border-[#E3E7E1] bg-white">
        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-[#F1F4F0]" />
        ) : inquiries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#526058]">
            No commercial trade inquiries found for the current role.
          </div>
        ) : (
          <div className="divide-y divide-[#E3E7E1]">
            {inquiries.map((item) => {
              const canAccept =
                authUser !== null &&
                canAcceptInquiry(authUser.role, authUser.org_id, item.seller_org_id);
              const priceDisplay = formatDisplayPrice(
                item.offered_price,
                item.listing_currency,
                displayCurrency,
                rates,
                item.listing_unit,
              );

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#526058]">
                      <span>Inquiry #{item.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>From: {item.sender_org_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>Seller: {item.seller_org_name}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          item.status === 'accepted' ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {item.status === 'accepted' ? 'Accepted & Dispatched' : 'Open Offer'}
                      </span>
                    </div>

                    <h2 className="mt-1 font-display text-base font-semibold text-[#14221B]">
                      {item.listing_title}
                    </h2>
                    <p className="mt-1 text-xs text-[#526058]">
                      Corridor: {item.origin_location} → {item.destination_location}
                    </p>
                    <p className="mt-2 text-sm text-[#526058]">{item.message}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 shrink-0">
                    <div>
                      <div className="text-[11px] text-[#526058]">Offered Price</div>
                      <div className="font-mono text-sm font-semibold text-[#14221B] tabular-nums">
                        {priceDisplay.primary}
                      </div>
                      {priceDisplay.secondary && (
                        <div className="font-mono text-[11px] text-[#526058] tabular-nums">
                          Base: {priceDisplay.secondary}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-[11px] text-[#526058]">Requested Volume</div>
                      <div className="font-mono text-sm font-semibold text-[#14221B] tabular-nums">
                        {formatQuantity(item.requested_quantity, item.listing_unit)}
                      </div>
                    </div>

                    <div>
                      {item.status === 'accepted' && item.tracking_code ? (
                        <button
                          type="button"
                          onClick={() => onTrackShipment(item.tracking_code!)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#14532D] bg-[#F1F4F0] px-3.5 py-2 font-mono text-xs font-semibold text-[#14532D] hover:bg-[#E3EAE1]"
                        >
                          <span>{item.tracking_code}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : canAccept ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleAcceptOffer(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
                        >
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {busyId === item.id
                              ? 'Creating Shipment...'
                              : 'Accept Offer & Create Shipment'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#526058]">
                          Seller or Admin required to accept
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Admin Organization Verification Panel */}
      {isAdmin && (
        <section className="mt-10 rounded-xl border border-[#E3E7E1] bg-white p-6">
          <div className="flex items-center gap-2 border-b border-[#E3E7E1] pb-4">
            <ShieldCheck className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14221B]">
                Verified Exporter & Farm Registry (Admin Control)
              </h2>
              <p className="text-xs text-[#526058]">
                Approve or revoke organization verification status across regional producers and
                importers.
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#E3E7E1]">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#14221B]">{org.name}</div>
                  <div className="text-xs text-[#526058]">
                    {org.org_type} · {org.region_country} · {org.contact_info}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold ${
                      org.verification_status === 'verified'
                        ? 'text-[#15803D]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {org.verification_status === 'verified'
                      ? 'Verified Exporter / Farm'
                      : 'Pending Review'}
                  </span>
                  <button
                    type="button"
                    disabled={orgBusyId === org.id}
                    onClick={() => handleToggleOrgVerify(org)}
                    className="rounded-lg border border-[#E3E7E1] px-3 py-1.5 text-xs font-medium text-[#14221B] hover:bg-[#F8F9F7] disabled:opacity-60"
                  >
                    {org.verification_status === 'verified' ? 'Revoke' : 'Approve Verification'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
