import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateShipmentProgress,
  canAcceptInquiry,
  canApproveQualityStatus,
  canPostListingType,
  canUpdateShipment,
  canVerifyOrganizations,
  determineInitialQualityStatus,
  filterAndSortListings,
  formatCurrency,
  generateTrackingCode,
  getNextShipmentStages,
  validateInquiryInput,
  validateListingInput,
} from './marketplace';
import { convertCurrency, DEFAULT_EXCHANGE_RATES, formatDisplayPrice } from './currency';
import type { Listing, ListingFilters } from '../types';

const SAMPLE_LISTINGS: Listing[] = [
  {
    id: 1,
    org_id: 1,
    type: 'sell',
    category: 'fruit',
    title: 'Deglet Nour Dates Branch Grade A',
    variety: 'Deglet Nour',
    description: 'Sorted export dates from Biskra oasis groves.',
    price_amount: 2.45,
    currency: 'USD',
    unit: 'kg',
    min_quantity: 1000,
    available_quantity: 22000,
    origin_location: 'Biskra, Algeria',
    destination_location: 'Marseille Port, France',
    commercial_terms: 'FOB Algiers / Reefer 4°C',
    priority_tag: 'urgent',
    status: 'active',
    created_at: '2026-11-20T10:00:00Z',
  },
  {
    id: 2,
    org_id: 2,
    type: 'wanted',
    category: 'vegetables',
    title: 'Spunta Ware Potatoes 45-70mm',
    variety: 'Spunta',
    description: 'Commercial buyer seeking washed ware potatoes.',
    price_amount: 68,
    currency: 'DZD',
    unit: 'kg',
    min_quantity: 5000,
    available_quantity: 40000,
    origin_location: 'Ain Defla, Algeria',
    destination_location: 'Setif Wholesale Hub',
    commercial_terms: 'DAP Setif Cold Hub',
    priority_tag: 'standard',
    status: 'active',
    created_at: '2026-11-22T10:00:00Z',
  },
  {
    id: 3,
    org_id: 3,
    type: 'sell',
    category: 'preserves',
    title: 'Double-Concentrated Tomato Paste 28-30 Brix',
    variety: 'Rio Grande',
    description: 'Aseptic drums 220kg for foodservice export.',
    price_amount: 1.42,
    currency: 'USD',
    unit: 'kg',
    min_quantity: 2000,
    available_quantity: 18000,
    origin_location: 'Mila, Algeria',
    destination_location: 'EU / Mediterranean Ports',
    commercial_terms: 'CIF Valencia / Genoa',
    priority_tag: 'premium',
    status: 'active',
    created_at: '2026-11-21T10:00:00Z',
  },
];

const DEFAULT_FILTERS: ListingFilters = {
  category: 'all',
  type: 'all',
  tag: 'all',
  origin: 'all',
  q: '',
  sort: 'newest',
};

test('filterAndSortListings filters by category, trade type, origin, and priority tag', () => {
  const fruitOnly = filterAndSortListings(SAMPLE_LISTINGS, {
    ...DEFAULT_FILTERS,
    category: 'fruit',
  });
  assert.equal(fruitOnly.length, 1);
  assert.equal(fruitOnly[0].id, 1);

  const wantedOnly = filterAndSortListings(SAMPLE_LISTINGS, {
    ...DEFAULT_FILTERS,
    type: 'wanted',
  });
  assert.equal(wantedOnly.length, 1);
  assert.equal(wantedOnly[0].id, 2);

  const milaOrigin = filterAndSortListings(SAMPLE_LISTINGS, {
    ...DEFAULT_FILTERS,
    origin: 'Mila',
  });
  assert.equal(milaOrigin.length, 1);
  assert.equal(milaOrigin[0].id, 3);
});

test('filterAndSortListings sorts by urgency and price', () => {
  const byUrgency = filterAndSortListings(SAMPLE_LISTINGS, {
    ...DEFAULT_FILTERS,
    sort: 'urgency',
  });
  assert.deepEqual(
    byUrgency.map((l) => l.id),
    [1, 3, 2],
  );

  const byPriceAsc = filterAndSortListings(SAMPLE_LISTINGS, {
    ...DEFAULT_FILTERS,
    sort: 'price_asc',
  });
  assert.deepEqual(
    byPriceAsc.map((l) => l.id),
    [3, 1, 2],
  );
});

test('validateListingInput catches missing required fields and min_quantity > available_quantity', () => {
  const invalidErrors = validateListingInput({
    org_id: 0,
    title: 'Ab',
    price_amount: -5,
    min_quantity: 500,
    available_quantity: 100,
  });
  assert.ok(invalidErrors.org_id);
  assert.ok(invalidErrors.title);
  assert.ok(invalidErrors.price_amount);
  assert.ok(invalidErrors.available_quantity);

  const validErrors = validateListingInput({
    org_id: 1,
    type: 'sell',
    category: 'fruit',
    title: 'Fresh Clementines Export Box',
    variety: 'Clementine Berkane',
    description: 'Washed and waxed export grade clementines packed in 10kg cartons.',
    price_amount: 0.95,
    currency: 'EUR',
    unit: 'kg',
    min_quantity: 1000,
    available_quantity: 15000,
    origin_location: 'Blida, Algeria',
    destination_location: 'Marseille, France',
    commercial_terms: 'FOB Algiers',
    priority_tag: 'featured',
  });
  assert.deepEqual(validErrors, {});
});

test('validateInquiryInput enforces minimum lot quantity', () => {
  const errors = validateInquiryInput(
    {
      sender_org_id: 6,
      offered_price: 2.3,
      requested_quantity: 400,
      message: 'Ready for immediate shipment pickup.',
    },
    1000,
  );
  assert.ok(errors.requested_quantity);

  const ok = validateInquiryInput(
    {
      sender_org_id: 6,
      offered_price: 2.3,
      requested_quantity: 2000,
      message: 'Ready for immediate shipment pickup.',
    },
    1000,
  );
  assert.deepEqual(ok, {});
});

test('shipment stage progression, tracking codes, and initial quality status behave deterministically', () => {
  assert.equal(calculateShipmentProgress('Order Confirmed'), 20);
  assert.equal(calculateShipmentProgress('Dispatched'), 60);
  assert.equal(calculateShipmentProgress('Delivered'), 100);
  assert.deepEqual(getNextShipmentStages('Customs / Transit Checkpoints'), [
    'Customs / Transit Checkpoints',
    'Delivered',
  ]);
  assert.equal(generateTrackingCode(912), 'GRM-2026-0912');
  assert.equal(formatCurrency(2.45, 'USD', 'kg'), '$2.45 / kg');
  assert.equal(formatCurrency(68, 'DZD', 'kg'), '68 DZD / kg');

  assert.equal(
    determineInitialQualityStatus({ harvest_date: '', cert_tags: [] }),
    'unverified',
  );
  assert.equal(
    determineInitialQualityStatus({
      harvest_date: '2026-11-24',
      commodity_specs: { acidity_pct: '0.32%' },
    }),
    'pending',
  );
});

test('multi-currency conversion calculates EUR/DZD/USD rates accurately', () => {
  const dzd = convertCurrency(2, 'USD', 'DZD', DEFAULT_EXCHANGE_RATES);
  assert.equal(Math.round(dzd), 269);

  const backToUsd = convertCurrency(134.5, 'DZD', 'USD', DEFAULT_EXCHANGE_RATES);
  assert.equal(Number(backToUsd.toFixed(2)), 1);

  const display = formatDisplayPrice(2, 'USD', 'EUR', DEFAULT_EXCHANGE_RATES, 'kg');
  assert.equal(display.primary, '€1.84 / kg');
  assert.equal(display.secondary, '$2.00 / kg');
});

test('RBAC permission helpers enforce role boundaries', () => {
  assert.equal(canPostListingType('buyer_importer', 'sell'), false);
  assert.equal(canPostListingType('buyer_importer', 'wanted'), true);
  assert.equal(canPostListingType('seller_producer', 'sell'), true);
  assert.equal(canPostListingType('quality_inspector', 'sell'), false);

  assert.equal(canApproveQualityStatus('seller_producer'), false);
  assert.equal(canApproveQualityStatus('quality_inspector'), true);
  assert.equal(canApproveQualityStatus('admin_logistics'), true);

  assert.equal(canAcceptInquiry('seller_producer', 1, 1), true);
  assert.equal(canAcceptInquiry('seller_producer', 1, 2), false);
  assert.equal(canAcceptInquiry('buyer_importer', 6, 1), false);
  assert.equal(canAcceptInquiry('admin_logistics', null, 2), true);

  assert.equal(canUpdateShipment('admin_logistics'), true);
  assert.equal(canUpdateShipment('seller_producer'), false);
  assert.equal(canVerifyOrganizations('admin_logistics'), true);
  assert.equal(canVerifyOrganizations('quality_inspector'), false);
});
