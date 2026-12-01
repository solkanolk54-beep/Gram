import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, PlusCircle, Search, Truck } from 'lucide-react';
import type { AuthUser, LanguageCode, Shipment, ShipmentStage } from '../types';
import { addShipmentEvent, fetchShipmentByCode, fetchShipments } from '../api/client';
import {
  SHIPMENT_STAGES,
  calculateShipmentProgress,
  canUpdateShipment,
  getNextShipmentStages,
  getShipmentStageIndex,
} from '../lib/marketplace';
import { TRANSLATIONS } from '../lib/i18n';

interface ShipmentTrackerViewProps {
  authUser: AuthUser | null;
  language: LanguageCode;
  initialTrackingCode?: string | null;
}

export function ShipmentTrackerView({
  authUser,
  language,
  initialTrackingCode,
}: ShipmentTrackerViewProps) {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [activeShipment, setActiveShipment] = useState<Shipment | null>(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  const [nextStage, setNextStage] = useState<ShipmentStage>('Dispatched');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isException, setIsException] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [eventFeedback, setEventFeedback] = useState<string | null>(null);
  const [eventError, setEventError] = useState<string | null>(null);

  const loadAllAndSelect = async (preferredCode?: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchShipments();
      setShipments(list);
      const code = preferredCode || initialTrackingCode || list[0]?.tracking_code;
      if (code) {
        const full = await fetchShipmentByCode(code);
        setActiveShipment(full);
        setTrackingInput(full.tracking_code);
        const available = getNextShipmentStages(full.current_status);
        setNextStage(available[Math.min(1, available.length - 1)] ?? full.current_status);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAndSelect(initialTrackingCode ?? undefined);
  }, [initialTrackingCode]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = trackingInput.trim().toUpperCase();
    if (!code) return;
    setError(null);
    setEventFeedback(null);
    try {
      const full = await fetchShipmentByCode(code);
      setActiveShipment(full);
      const available = getNextShipmentStages(full.current_status);
      setNextStage(available[Math.min(1, available.length - 1)] ?? full.current_status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tracking code not found');
    }
  };

  const handleSelectShipment = async (code: string) => {
    setTrackingInput(code);
    setError(null);
    setEventFeedback(null);
    try {
      const full = await fetchShipmentByCode(code);
      setActiveShipment(full);
      const available = getNextShipmentStages(full.current_status);
      setNextStage(available[Math.min(1, available.length - 1)] ?? full.current_status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shipment');
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;
    setEventError(null);
    setEventFeedback(null);

    if (location.trim().length < 2 || description.trim().length < 5) {
      setEventError('Provide a valid checkpoint location and milestone description.');
      return;
    }

    setSubmitting(true);
    try {
      await addShipmentEvent(activeShipment.id, {
        status: nextStage,
        location: location.trim(),
        description: description.trim(),
        is_exception: isException,
      });
      setLocation('');
      setDescription('');
      setIsException(false);
      setEventFeedback(`Milestone "${nextStage}" recorded on ${activeShipment.tracking_code}.`);
      await loadAllAndSelect(activeShipment.tracking_code);
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Failed to append milestone');
    } finally {
      setSubmitting(false);
    }
  };

  const currentStageIdx = activeShipment
    ? getShipmentStageIndex(activeShipment.current_status)
    : 0;
  const canAppend = authUser ? canUpdateShipment(authUser.role) : false;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E7E1] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-[#14532D]">Cold-Chain & Freight Corridor Telemetry</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
            {t.nav.shipments}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526058]">
            Monitor active regional and Mediterranean export shipments from packing dock to port
            customs clearance and final POD delivery.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex w-full max-w-md items-center gap-2">
          <div className="relative flex-1">
            <label htmlFor="tracking-search" className="sr-only">
              Enter shipment tracking code
            </label>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526058]"
              aria-hidden="true"
            />
            <input
              id="tracking-search"
              type="text"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder="Tracking code (e.g. GRM-DZ-2026-841)"
              className="w-full rounded-lg border border-[#E3E7E1] bg-white py-2 ps-9 pe-3 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
          >
            {t.hero.trackShipment}
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Active Shipments Selector */}
        <div className="lg:col-span-4">
          <div className="rounded-xl border border-[#E3E7E1] bg-white p-4">
            <h2 className="px-2 text-xs font-semibold text-[#526058]">
              Active Corridor Shipments ({shipments.length})
            </h2>

            {loading && shipments.length === 0 ? (
              <div className="mt-3 h-48 animate-pulse rounded-lg bg-[#F1F4F0]" />
            ) : (
              <div className="mt-3 divide-y divide-[#E3E7E1]">
                {shipments.map((s) => {
                  const selected = activeShipment?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectShipment(s.tracking_code)}
                      className={`w-full px-3 py-3.5 text-start transition-colors ${
                        selected ? 'bg-[#F1F4F0]' : 'hover:bg-[#F8F9F7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#14532D]">
                          {s.tracking_code}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            s.has_exception
                              ? 'text-[#B91C1C]'
                              : s.current_status === 'Delivered'
                                ? 'text-[#15803D]'
                                : 'text-[#526058]'
                          }`}
                        >
                          {s.has_exception ? 'Delay Alert' : t.stages[s.current_status]}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-semibold text-[#14221B]">
                        {s.listing_title}
                      </div>
                      <div className="mt-1 text-xs text-[#526058]">
                        {s.origin_hub} → {s.destination_hub}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Detailed Stage Stepper & Milestone Timeline */}
        <div className="lg:col-span-8">
          {activeShipment && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3E7E1] pb-5">
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#14532D]">
                      {activeShipment.tracking_code}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#14221B]">
                      {activeShipment.listing_title}
                    </h2>
                    <p className="mt-1 text-xs text-[#526058]">
                      Seller: {activeShipment.seller_name} → Buyer: {activeShipment.buyer_name}
                    </p>
                  </div>

                  <div className="text-end">
                    <div className="text-xs text-[#526058]">Estimated Arrival</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221B] tabular-nums">
                      {new Date(activeShipment.eta_at).toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#14532D] tabular-nums">
                      Progress: {calculateShipmentProgress(activeShipment.current_status)}%
                    </div>
                  </div>
                </div>

                {activeShipment.has_exception && activeShipment.exception_note && (
                  <div className="mt-5 flex items-start gap-3 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">Transit Exception Alert: </span>
                      <span>{activeShipment.exception_note}</span>
                    </div>
                  </div>
                )}

                {/* 5-Stage Progress Stepper */}
                <div className="mt-6">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                    {SHIPMENT_STAGES.map((stage, idx) => {
                      const completed = idx <= currentStageIdx;
                      const isCurrent = idx === currentStageIdx;
                      return (
                        <div
                          key={stage}
                          className={`rounded-lg border p-3 ${
                            isCurrent
                              ? 'border-[#14532D] bg-[#F1F4F0]'
                              : completed
                                ? 'border-[#BBF7D0] bg-white'
                                : 'border-[#E3E7E1] bg-[#F8F9F7]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono text-[#526058]">
                            <span>0{idx + 1}</span>
                            {completed && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-[#15803D]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div
                            className={`mt-1.5 text-xs font-semibold leading-snug ${
                              completed ? 'text-[#14221B]' : 'text-[#526058]'
                            }`}
                          >
                            {t.stages[stage]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E3E7E1] pt-5 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-[#526058]">Origin Hub</dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#14221B]">
                      <MapPin className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                      <span>{activeShipment.origin_hub}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526058]">Destination Hub</dt>
                    <dd className="mt-1 text-sm font-medium text-[#14221B]">
                      {activeShipment.destination_hub}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526058]">Transport Mode</dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#14221B]">
                      <Truck className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                      <span>{activeShipment.transport_mode}</span>
                    </dd>
                  </div>
                </dl>
              </section>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                <section className="rounded-xl border border-[#E3E7E1] bg-white p-6 md:col-span-7">
                  <h3 className="font-display text-base font-semibold text-[#14221B]">
                    Transit Checkpoint Timeline
                  </h3>

                  <ol className="mt-4 space-y-4">
                    {(activeShipment.events ?? []).map((ev) => (
                      <li
                        key={ev.id}
                        className="border-b border-[#E3E7E1] pb-4 last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-semibold ${
                              ev.is_exception ? 'text-[#B91C1C]' : 'text-[#14532D]'
                            }`}
                          >
                            {t.stages[ev.status]} · {ev.location}
                          </span>
                          <span className="font-mono text-[#526058] tabular-nums">
                            {new Date(ev.occurred_at).toLocaleString('en-GB', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#526058]">
                          {ev.description}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="rounded-xl border border-[#E3E7E1] bg-white p-6 md:col-span-5">
                  <h3 className="font-display text-base font-semibold text-[#14221B]">
                    Log Transit Milestone
                  </h3>

                  {!canAppend ? (
                    <p className="mt-3 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-3 text-xs text-[#526058]">
                      Milestone updates are restricted to <strong>Admin & Logistics</strong>. Switch
                      to Admin & Logistics in the role switcher to log transit or customs events.
                    </p>
                  ) : (
                    <form onSubmit={handleAddEvent} className="mt-4 space-y-3.5">
                      <div>
                        <label
                          htmlFor="milestone-stage"
                          className="block text-xs font-medium text-[#526058]"
                        >
                          Stage
                        </label>
                        <select
                          id="milestone-stage"
                          value={nextStage}
                          onChange={(e) => setNextStage(e.target.value as ShipmentStage)}
                          className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                        >
                          {SHIPMENT_STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {t.stages[stage]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="milestone-location"
                          className="block text-xs font-medium text-[#526058]"
                        >
                          Checkpoint Location
                        </label>
                        <input
                          id="milestone-location"
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g. Port of Marseille Gate 2"
                          className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="milestone-desc"
                          className="block text-xs font-medium text-[#526058]"
                        >
                          Checkpoint Notes
                        </label>
                        <textarea
                          id="milestone-desc"
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Customs clearance completed; cold-chain log 4.1°C..."
                          className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 text-xs text-[#526058]">
                        <input
                          type="checkbox"
                          checked={isException}
                          onChange={(e) => setIsException(e.target.checked)}
                          className="h-4 w-4 accent-[#B45309]"
                        />
                        <span>Flag as delay or cold-chain exception</span>
                      </label>

                      {eventError && <p className="text-xs text-[#B91C1C]">{eventError}</p>}
                      {eventFeedback && (
                        <p className="text-xs font-medium text-[#15803D]">{eventFeedback}</p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
                      >
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{submitting ? 'Recording...' : 'Append Milestone'}</span>
                      </button>
                    </form>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
