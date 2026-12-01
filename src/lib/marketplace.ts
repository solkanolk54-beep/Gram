import type {
  Category,
  CommoditySpecs,
  Listing,
  ListingFilters,
  PriorityTag,
  ShipmentStage,
  TradeType,
  UnitType,
  UserRole,
  VerificationStatus,
} from '../types';
import { formatCurrencyAmount } from './currency';

export const SHIPMENT_STAGES: ShipmentStage[] = [
  'Order Confirmed',
  'Quality & Packing',
  'Dispatched',
  'Customs / Transit Checkpoints',
  'Delivered',
];

export const CATEGORY_LABELS: Record<Category, string> = {
  fruit: 'Fruit',
  vegetables: 'Vegetables',
  preserves: 'Preserves',
  other: 'Other',
};

export const CATEGORY_IMAGES: Record<Category, string> = {
  fruit: '/src/assets/images/cat_fruit_deglet_citrus_1795613690662.jpg',
  vegetables: '/src/assets/images/cat_vegetables_produce_1795613690169.jpg',
  preserves: '/src/assets/images/cat_preserves_tomato_olives_1795613690997.jpg',
  other: '/src/assets/images/cat_other_olive_oil_1795613690343.jpg',
};

export const HERO_IMAGE = '/src/assets/images/hero_mediterranean_harvest_1795613689426.jpg';

const PRIORITY_WEIGHT: Record<PriorityTag, number> = {
  urgent: 4,
  premium: 3,
  featured: 2,
  standard: 1,
};

export function filterAndSortListings(
  listings: Listing[],
  filters: ListingFilters,
): Listing[] {
  const query = filters.q.trim().toLowerCase();
  const originFilter = filters.origin.trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (filters.category !== 'all' && item.category !== filters.category) {
      return false;
    }
    if (filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (filters.tag !== 'all' && item.priority_tag !== filters.tag) {
      return false;
    }
    if (originFilter && originFilter !== 'all') {
      const originMatch = item.origin_location.toLowerCase().includes(originFilter);
      const destMatch = item.destination_location.toLowerCase().includes(originFilter);
      if (!originMatch && !destMatch) {
        return false;
      }
    }
    if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
      if (item.price_amount < filters.minPrice) return false;
    }
    if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
      if (item.price_amount > filters.maxPrice) return false;
    }
    if (typeof filters.minQty === 'number' && !Number.isNaN(filters.minQty)) {
      if (item.available_quantity < filters.minQty) return false;
    }
    if (query) {
      const haystack = [
        item.title,
        item.variety,
        item.description,
        item.origin_location,
        item.destination_location,
        item.commercial_terms,
        item.organization?.name ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'urgency': {
        const diff = PRIORITY_WEIGHT[b.priority_tag] - PRIORITY_WEIGHT[a.priority_tag];
        if (diff !== 0) return diff;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      case 'price_asc':
        return a.price_amount - b.price_amount;
      case 'price_desc':
        return b.price_amount - a.price_amount;
      case 'newest':
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });
}

export interface NewListingPayload {
  org_id: number;
  type: TradeType;
  category: Category;
  title: string;
  variety: string;
  description: string;
  price_amount: number;
  currency: 'USD' | 'EUR' | 'DZD';
  unit: UnitType;
  min_quantity: number;
  available_quantity: number;
  origin_location: string;
  destination_location: string;
  commercial_terms: string;
  priority_tag: PriorityTag;
  harvest_date?: string;
  grade_spec?: string;
  packaging_spec?: string;
  storage_temp_c?: string;
  moisture_or_brix?: string;
  cert_tags?: string[];
  commodity_specs?: CommoditySpecs;
}

export function determineInitialQualityStatus(input: {
  harvest_date?: string;
  moisture_or_brix?: string;
  cert_tags?: string[];
  commodity_specs?: CommoditySpecs;
}): VerificationStatus {
  const hasHarvest = Boolean(input.harvest_date && input.harvest_date.trim().length >= 4);
  const hasLabMetrics = Boolean(
    input.moisture_or_brix &&
      input.moisture_or_brix.trim().length > 0 &&
      input.moisture_or_brix.trim().toLowerCase() !== 'per export standard',
  );
  const hasCerts = Array.isArray(input.cert_tags) && input.cert_tags.length > 0;
  const specs = input.commodity_specs ?? {};
  const hasCommoditySpecs = Object.values(specs).some(
    (v) => typeof v === 'string' && v.trim().length > 0,
  );

  return hasHarvest && (hasLabMetrics || hasCerts || hasCommoditySpecs)
    ? 'pending'
    : 'unverified';
}

export function validateListingInput(
  input: Partial<NewListingPayload>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.org_id || input.org_id <= 0) {
    errors.org_id = 'Select a verified trading organization.';
  }
  if (!input.title || input.title.trim().length < 5) {
    errors.title = 'Enter a descriptive lot title (at least 5 characters).';
  }
  if (!input.variety || input.variety.trim().length < 2) {
    errors.variety = 'Specify cultivar or product variety.';
  }
  if (!input.origin_location || input.origin_location.trim().length < 2) {
    errors.origin_location = 'Enter origin region or port.';
  }
  if (!input.destination_location || input.destination_location.trim().length < 2) {
    errors.destination_location = 'Enter target delivery hub or export corridor.';
  }
  if (typeof input.price_amount !== 'number' || Number.isNaN(input.price_amount) || input.price_amount <= 0) {
    errors.price_amount = 'Enter a positive unit price.';
  }
  if (typeof input.min_quantity !== 'number' || Number.isNaN(input.min_quantity) || input.min_quantity <= 0) {
    errors.min_quantity = 'Minimum order quantity must be greater than zero.';
  }
  if (
    typeof input.available_quantity !== 'number' ||
    Number.isNaN(input.available_quantity) ||
    input.available_quantity <= 0
  ) {
    errors.available_quantity = 'Total available or requested volume must be greater than zero.';
  } else if (
    typeof input.min_quantity === 'number' &&
    input.available_quantity < input.min_quantity
  ) {
    errors.available_quantity = 'Total volume cannot be less than minimum order quantity.';
  }
  if (!input.commercial_terms || input.commercial_terms.trim().length < 3) {
    errors.commercial_terms = 'Specify Incoterms or commercial terms (e.g. FOB Algiers, EXW Biskra).';
  }
  if (!input.description || input.description.trim().length < 12) {
    errors.description = 'Provide a short commercial specification (at least 12 characters).';
  }

  return errors;
}

export interface NewInquiryPayload {
  sender_org_id: number;
  offered_price: number;
  requested_quantity: number;
  message: string;
}

export function validateInquiryInput(
  input: Partial<NewInquiryPayload>,
  minQuantity: number,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.sender_org_id || input.sender_org_id <= 0) {
    errors.sender_org_id = 'Select your organization.';
  }
  if (typeof input.offered_price !== 'number' || Number.isNaN(input.offered_price) || input.offered_price <= 0) {
    errors.offered_price = 'Enter a valid offered price per unit.';
  }
  if (
    typeof input.requested_quantity !== 'number' ||
    Number.isNaN(input.requested_quantity) ||
    input.requested_quantity <= 0
  ) {
    errors.requested_quantity = 'Enter a valid quantity.';
  } else if (input.requested_quantity < minQuantity) {
    errors.requested_quantity = `Requested volume must meet the minimum lot size of ${minQuantity}.`;
  }
  if (!input.message || input.message.trim().length < 8) {
    errors.message = 'Include delivery timing or commercial notes (at least 8 characters).';
  }
  return errors;
}

export function generateTrackingCode(sequenceNum: number): string {
  const padded = String(sequenceNum).padStart(4, '0');
  return `GRM-2026-${padded}`;
}

export function getShipmentStageIndex(status: ShipmentStage): number {
  const idx = SHIPMENT_STAGES.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export function calculateShipmentProgress(status: ShipmentStage): number {
  const idx = getShipmentStageIndex(status);
  return Math.round(((idx + 1) / SHIPMENT_STAGES.length) * 100);
}

export function getNextShipmentStages(currentStatus: ShipmentStage): ShipmentStage[] {
  const idx = getShipmentStageIndex(currentStatus);
  return SHIPMENT_STAGES.slice(idx);
}

export function formatCurrency(
  amount: number,
  currency: 'USD' | 'EUR' | 'DZD',
  unit?: UnitType,
): string {
  return formatCurrencyAmount(amount, currency, unit);
}

export function formatQuantity(qty: number, unit: UnitType): string {
  return `${qty.toLocaleString('en-US')} ${unit}${qty !== 1 && unit === 'box' ? 'es' : qty !== 1 && unit === 'ton' ? 's' : qty !== 1 && unit === 'liter' ? 's' : ''}`;
}

// RBAC Permission Helpers (shared between server & UI)
export function canPostListingType(role: UserRole, tradeType: TradeType): boolean {
  if (role === 'admin_logistics') return true;
  if (role === 'seller_producer') return true;
  if (role === 'buyer_importer') return tradeType === 'wanted';
  return false;
}

export function canApproveQualityStatus(role: UserRole): boolean {
  return role === 'quality_inspector' || role === 'admin_logistics';
}

export function canEditQualitySpecs(
  role: UserRole,
  userOrgId: number | null,
  listingOrgId: number,
): boolean {
  if (role === 'quality_inspector' || role === 'admin_logistics') return true;
  if (role === 'seller_producer' && userOrgId === listingOrgId) return true;
  return false;
}

export function canAcceptInquiry(
  role: UserRole,
  userOrgId: number | null,
  listingOrgId: number,
): boolean {
  if (role === 'admin_logistics') return true;
  if (role === 'seller_producer' && userOrgId === listingOrgId) return true;
  return false;
}

export function canUpdateShipment(role: UserRole): boolean {
  return role === 'admin_logistics';
}

export function canVerifyOrganizations(role: UserRole): boolean {
  return role === 'admin_logistics';
}
