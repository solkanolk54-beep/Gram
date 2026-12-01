import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import type {
  AuthUser,
  Category,
  CommoditySpecs,
  Organization,
  PriorityTag,
  TradeType,
  UnitType,
} from '../types';
import { createListing } from '../api/client';
import {
  canPostListingType,
  validateListingInput,
  type NewListingPayload,
} from '../lib/marketplace';

interface PostListingWizardProps {
  organizations: Organization[];
  authUser: AuthUser | null;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

const CERT_CHOICES = [
  'Phytosanitary Certificate',
  'EUR.1 Origin',
  'GlobalGAP',
  'ISO 22000',
  'HACCP',
  'Organic Cert',
];

export function PostListingWizard({
  organizations,
  authUser,
  onClose,
  onCreated,
}: PostListingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const role = authUser?.role ?? 'seller_producer';
  const canSell = canPostListingType(role, 'sell');
  const canWanted = canPostListingType(role, 'wanted');

  const [orgId, setOrgId] = useState<number>(
    authUser?.org_id ?? organizations[0]?.id ?? 1,
  );
  const [type, setType] = useState<TradeType>(canSell ? 'sell' : 'wanted');
  const [category, setCategory] = useState<Category>('fruit');
  const [title, setTitle] = useState('');
  const [variety, setVariety] = useState('');
  const [description, setDescription] = useState('');

  const [priceAmount, setPriceAmount] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'DZD'>('USD');
  const [unit, setUnit] = useState<UnitType>('kg');
  const [minQty, setMinQty] = useState('1000');
  const [availQty, setAvailQty] = useState('10000');
  const [originLocation, setOriginLocation] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [commercialTerms, setCommercialTerms] = useState('');

  const [harvestDate, setHarvestDate] = useState('2026-11-24');
  const [gradeSpec, setGradeSpec] = useState('Export Class I');
  const [packagingSpec, setPackagingSpec] = useState('10kg ventilated cartons on Euro-pallets');
  const [storageTemp, setStorageTemp] = useState('Cold Chain (4°C – 6°C)');
  const [moistureBrix, setMoistureBrix] = useState('');
  const [commoditySpecs, setCommoditySpecs] = useState<CommoditySpecs>({});
  const [priorityTag, setPriorityTag] = useState<PriorityTag>('standard');
  const [certTags, setCertTags] = useState<string[]>(['Phytosanitary Certificate']);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authUser?.org_id) setOrgId(authUser.org_id);
    if (!canSell && canWanted) setType('wanted');
  }, [authUser?.org_id, canSell, canWanted]);

  const toggleCert = (cert: string) => {
    setCertTags((prev) =>
      prev.includes(cert) ? prev.filter((c) => c !== cert) : [...prev, cert],
    );
  };

  const updateSpec = (key: keyof CommoditySpecs, value: string) => {
    setCommoditySpecs((prev) => ({ ...prev, [key]: value }));
  };

  const validateStep = (currentStep: 1 | 2 | 3): boolean => {
    const stepErrors: Record<string, string> = {};
    if (currentStep === 1) {
      if (!orgId) stepErrors.org_id = 'Select an organization.';
      if (title.trim().length < 5) stepErrors.title = 'Enter a descriptive title (min 5 chars).';
      if (variety.trim().length < 2) stepErrors.variety = 'Enter variety or cultivar.';
      if (description.trim().length < 12) {
        stepErrors.description = 'Enter commercial lot description (min 12 chars).';
      }
    } else if (currentStep === 2) {
      const price = Number(priceAmount);
      const min = Number(minQty);
      const avail = Number(availQty);
      if (!priceAmount || Number.isNaN(price) || price <= 0) {
        stepErrors.price_amount = 'Enter a valid unit price greater than 0.';
      }
      if (!minQty || Number.isNaN(min) || min <= 0) {
        stepErrors.min_quantity = 'Enter a valid minimum order quantity.';
      }
      if (!availQty || Number.isNaN(avail) || avail <= 0) {
        stepErrors.available_quantity = 'Enter total volume greater than 0.';
      } else if (avail < min) {
        stepErrors.available_quantity = 'Total volume cannot be less than minimum quantity.';
      }
      if (originLocation.trim().length < 2) {
        stepErrors.origin_location = 'Enter origin region or facility.';
      }
      if (destinationLocation.trim().length < 2) {
        stepErrors.destination_location = 'Enter target delivery hub or export port.';
      }
      if (commercialTerms.trim().length < 3) {
        stepErrors.commercial_terms = 'Specify Incoterms or commercial terms.';
      }
    }

    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => (prev === 1 ? 2 : 3));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }

    const payload: NewListingPayload = {
      org_id: orgId,
      type,
      category,
      title: title.trim(),
      variety: variety.trim(),
      description: description.trim(),
      price_amount: Number(priceAmount),
      currency,
      unit,
      min_quantity: Number(minQty),
      available_quantity: Number(availQty),
      origin_location: originLocation.trim(),
      destination_location: destinationLocation.trim(),
      commercial_terms: commercialTerms.trim(),
      priority_tag: priorityTag,
      harvest_date: harvestDate.trim(),
      grade_spec: gradeSpec.trim(),
      packaging_spec: packagingSpec.trim(),
      storage_temp_c: storageTemp.trim(),
      moisture_or_brix: moistureBrix.trim() || 'Per Export Standard',
      cert_tags: certTags,
      commodity_specs: commoditySpecs,
    };

    const fullErrors = validateListingInput(payload);
    if (Object.keys(fullErrors).length > 0) {
      setErrors(fullErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      await createListing(payload);
      await onCreated();
      onClose();
    } catch (err) {
      setErrors({
        submit: err instanceof Error ? err.message : 'Unable to publish listing',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!canSell && !canWanted) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E3E7E1] bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#14221B]">
            Role Restriction
          </h2>
          <p className="mt-2 text-sm text-[#526058]">
            The <strong>Quality Inspector</strong> role audits compliance passports and cannot
            publish commercial listings. Switch to Seller / Producer, Buyer / Importer, or Admin &
            Logistics to post a lot.
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E7E1] pb-4">
          <div>
            <p className="font-mono text-xs text-[#14532D]">Step {step} of 3</p>
            <h2 id="wizard-title" className="mt-1 font-display text-xl font-bold text-[#14221B]">
              Publish Wholesale Offer or Buy Request
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="rounded-lg border border-[#E3E7E1] p-2 text-[#526058] hover:bg-[#F8F9F7] hover:text-[#14221B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          {[
            { num: 1, label: '01. Commodity & Type' },
            { num: 2, label: '02. Pricing & Corridor' },
            { num: 3, label: '03. Quality & Placement' },
          ].map((s) => (
            <div
              key={s.num}
              className={`rounded-lg border px-3 py-2 font-medium ${
                step === s.num
                  ? 'border-[#14532D] bg-[#F1F4F0] text-[#14221B]'
                  : step > s.num
                    ? 'border-[#BBF7D0] bg-white text-[#15803D]'
                    : 'border-[#E3E7E1] bg-[#F8F9F7] text-[#526058]'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!canSell}
                  onClick={() => setType('sell')}
                  className={`rounded-lg border px-4 py-3 text-start transition-colors disabled:opacity-50 ${
                    type === 'sell'
                      ? 'border-[#14532D] bg-[#F1F4F0]'
                      : 'border-[#E3E7E1] bg-white hover:bg-[#F8F9F7]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#14221B]">Sell Offer (For Sale)</div>
                  <div className="mt-0.5 text-xs text-[#526058]">
                    {canSell
                      ? 'Auto-links Quality Verification record'
                      : 'Seller / Producer role required'}
                  </div>
                </button>
                <button
                  type="button"
                  disabled={!canWanted}
                  onClick={() => setType('wanted')}
                  className={`rounded-lg border px-4 py-3 text-start transition-colors disabled:opacity-50 ${
                    type === 'wanted'
                      ? 'border-[#14532D] bg-[#F1F4F0]'
                      : 'border-[#E3E7E1] bg-white hover:bg-[#F8F9F7]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#14221B]">Buy Request (Wanted)</div>
                  <div className="mt-0.5 text-xs text-[#526058]">
                    Commercial procurement tender
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-org" className="block text-xs font-medium text-[#526058]">
                    Publishing Organization
                  </label>
                  <select
                    id="wiz-org"
                    value={orgId}
                    disabled={Boolean(authUser?.org_id && authUser.role !== 'admin_logistics')}
                    onChange={(e) => setOrgId(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] disabled:opacity-75 focus:border-[#14532D] focus:bg-white focus:outline-none"
                  >
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.region_country})
                      </option>
                    ))}
                  </select>
                  {errors.org_id && <p className="mt-1 text-xs text-[#B91C1C]">{errors.org_id}</p>}
                </div>

                <div>
                  <label htmlFor="wiz-cat" className="block text-xs font-medium text-[#526058]">
                    Category
                  </label>
                  <select
                    id="wiz-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  >
                    <option value="fruit">Fruit (Citrus, Dates, Orchard)</option>
                    <option value="vegetables">Vegetables (Potatoes, Onions, Fresh)</option>
                    <option value="preserves">Preserves (Pastes, Brined Olives, Jams)</option>
                    <option value="other">Other (Olive Oil, Honey, Grains)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="wiz-title" className="block text-xs font-medium text-[#526058]">
                  Listing Title
                </label>
                <input
                  id="wiz-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Valencia Late Oranges — Calibrated Export Grade"
                  className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
                {errors.title && <p className="mt-1 text-xs text-[#B91C1C]">{errors.title}</p>}
              </div>

              <div>
                <label htmlFor="wiz-variety" className="block text-xs font-medium text-[#526058]">
                  Cultivar / Variety
                </label>
                <input
                  id="wiz-variety"
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="e.g. Valencia Late / Deglet Nour / Chemlal"
                  className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
                {errors.variety && <p className="mt-1 text-xs text-[#B91C1C]">{errors.variety}</p>}
              </div>

              <div>
                <label htmlFor="wiz-desc" className="block text-xs font-medium text-[#526058]">
                  Commercial Specification & Condition Notes
                </label>
                <textarea
                  id="wiz-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe harvest condition, palletization, fumigation, or buyer quality requirements..."
                  className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.description}</p>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="wiz-price" className="block text-xs font-medium text-[#526058]">
                    {type === 'wanted' ? 'Target Unit Price' : 'Unit Price'}
                  </label>
                  <input
                    id="wiz-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    placeholder="2.40"
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                  {errors.price_amount && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.price_amount}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wiz-currency" className="block text-xs font-medium text-[#526058]">
                    Currency
                  </label>
                  <select
                    id="wiz-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'DZD')}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="DZD">DZD (DA)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wiz-unit" className="block text-xs font-medium text-[#526058]">
                    Trade Unit
                  </label>
                  <select
                    id="wiz-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as UnitType)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="ton">Metric Ton (ton)</option>
                    <option value="box">Export Box (box)</option>
                    <option value="liter">Liter (liter)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-minqty" className="block text-xs font-medium text-[#526058]">
                    Minimum Order Quantity ({unit})
                  </label>
                  <input
                    id="wiz-minqty"
                    type="number"
                    min="1"
                    value={minQty}
                    onChange={(e) => setMinQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                  {errors.min_quantity && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.min_quantity}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wiz-availqty" className="block text-xs font-medium text-[#526058]">
                    Total {type === 'wanted' ? 'Required' : 'Available'} Volume ({unit})
                  </label>
                  <input
                    id="wiz-availqty"
                    type="number"
                    min="1"
                    value={availQty}
                    onChange={(e) => setAvailQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                  {errors.available_quantity && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.available_quantity}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-origin" className="block text-xs font-medium text-[#526058]">
                    Origin Location / Region
                  </label>
                  <input
                    id="wiz-origin"
                    type="text"
                    value={originLocation}
                    onChange={(e) => setOriginLocation(e.target.value)}
                    placeholder="e.g. Mila, Algeria"
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                  {errors.origin_location && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.origin_location}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wiz-dest" className="block text-xs font-medium text-[#526058]">
                    Target Delivery Hub / Export Port
                  </label>
                  <input
                    id="wiz-dest"
                    type="text"
                    value={destinationLocation}
                    onChange={(e) => setDestinationLocation(e.target.value)}
                    placeholder="e.g. Marseille Port, France"
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                  {errors.destination_location && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.destination_location}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="wiz-terms" className="block text-xs font-medium text-[#526058]">
                  Commercial Terms & Incoterms
                </label>
                <input
                  id="wiz-terms"
                  type="text"
                  value={commercialTerms}
                  onChange={(e) => setCommercialTerms(e.target.value)}
                  placeholder="e.g. FOB Algiers · Irrevocable L/C or 30% TT"
                  className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
                {errors.commercial_terms && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.commercial_terms}</p>
                )}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-harvest" className="block text-xs font-medium text-[#526058]">
                    Harvest / Production Date (Optional for Unverified)
                  </label>
                  <input
                    id="wiz-harvest"
                    type="text"
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    placeholder="YYYY-MM-DD"
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wiz-grade" className="block text-xs font-medium text-[#526058]">
                    Grade / Size Calibration
                  </label>
                  <input
                    id="wiz-grade"
                    type="text"
                    value={gradeSpec}
                    onChange={(e) => setGradeSpec(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wiz-pkg" className="block text-xs font-medium text-[#526058]">
                    Packaging Format
                  </label>
                  <input
                    id="wiz-pkg"
                    type="text"
                    value={packagingSpec}
                    onChange={(e) => setPackagingSpec(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wiz-temp" className="block text-xs font-medium text-[#526058]">
                    Storage Regime
                  </label>
                  <input
                    id="wiz-temp"
                    type="text"
                    value={storageTemp}
                    onChange={(e) => setStorageTemp(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Dynamic Commodity-Specific Inputs */}
              {category === 'other' && (
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-3">
                  <div>
                    <label htmlFor="wiz-acidity" className="block text-[11px] text-[#526058]">
                      Acidity %
                    </label>
                    <input
                      id="wiz-acidity"
                      type="text"
                      value={commoditySpecs.acidity_pct ?? ''}
                      onChange={(e) => updateSpec('acidity_pct', e.target.value)}
                      placeholder="<= 0.4%"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-press" className="block text-[11px] text-[#526058]">
                      Press Method
                    </label>
                    <input
                      id="wiz-press"
                      type="text"
                      value={commoditySpecs.press_method ?? ''}
                      onChange={(e) => updateSpec('press_method', e.target.value)}
                      placeholder="Cold Pressed"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}

              {(category === 'fruit' || category === 'vegetables') && (
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-3">
                  <div>
                    <label htmlFor="wiz-cal" className="block text-[11px] text-[#526058]">
                      Calibration / Size (mm)
                    </label>
                    <input
                      id="wiz-cal"
                      type="text"
                      value={commoditySpecs.calibration_size ?? ''}
                      onChange={(e) => updateSpec('calibration_size', e.target.value)}
                      placeholder="60–72 mm"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-brix-lvl" className="block text-[11px] text-[#526058]">
                      Brix / Moisture %
                    </label>
                    <input
                      id="wiz-brix-lvl"
                      type="text"
                      value={commoditySpecs.brix_level ?? ''}
                      onChange={(e) => updateSpec('brix_level', e.target.value)}
                      placeholder="11.5° Brix"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              {category === 'preserves' && (
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] p-3">
                  <div>
                    <label htmlFor="wiz-netwt" className="block text-[11px] text-[#526058]">
                      Net Weight & Packaging Type
                    </label>
                    <input
                      id="wiz-netwt"
                      type="text"
                      value={commoditySpecs.net_weight ?? ''}
                      onChange={(e) => updateSpec('net_weight', e.target.value)}
                      placeholder="220 kg Aseptic Drum"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-batch" className="block text-[11px] text-[#526058]">
                      Batch Code & Expiry
                    </label>
                    <input
                      id="wiz-batch"
                      type="text"
                      value={commoditySpecs.batch_code ?? ''}
                      onChange={(e) => updateSpec('batch_code', e.target.value)}
                      placeholder="ML-2026 · 2028-11"
                      className="mt-1 w-full rounded-md border border-[#E3E7E1] bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-brix" className="block text-xs font-medium text-[#526058]">
                    Lab Summary (Moisture / Brix / Acidity)
                  </label>
                  <input
                    id="wiz-brix"
                    type="text"
                    value={moistureBrix}
                    onChange={(e) => setMoistureBrix(e.target.value)}
                    placeholder="e.g. Moisture 18.5% · 68° Brix"
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 font-mono text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wiz-priority" className="block text-xs font-medium text-[#526058]">
                    Marketplace Placement
                  </label>
                  <select
                    id="wiz-priority"
                    value={priorityTag}
                    onChange={(e) => setPriorityTag(e.target.value as PriorityTag)}
                    className="mt-1 w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] px-3 py-2 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  >
                    <option value="standard">Standard Placement</option>
                    <option value="urgent">Urgent (Time-Sensitive Lot)</option>
                    <option value="premium">Premium Export Lot</option>
                    <option value="featured">Featured Corridor Lot</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#526058]">
                  Available / Required Certifications
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {CERT_CHOICES.map((cert) => (
                    <label
                      key={cert}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E3E7E1] px-3 py-2 text-xs text-[#14221B]"
                    >
                      <input
                        type="checkbox"
                        checked={certTags.includes(cert)}
                        onChange={() => toggleCert(cert)}
                        className="h-3.5 w-3.5 accent-[#14532D]"
                      />
                      <span>{cert}</span>
                    </label>
                  ))}
                </div>
              </div>

              {errors.submit && (
                <p className="text-xs text-[#B91C1C]">{errors.submit}</p>
              )}
            </>
          )}

          <div className="flex items-center justify-between border-t border-[#E3E7E1] pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E7E1] px-4 py-2 text-sm font-medium text-[#14221B] hover:bg-[#F8F9F7]"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                <span>Previous</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E3E7E1] px-4 py-2 text-sm font-medium text-[#526058] hover:bg-[#F8F9F7]"
              >
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button
                key="btn-continue"
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            ) : (
              <button
                key="btn-publish"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Publishing...' : 'Publish Listing'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
