import type {
  AuthUser,
  CommoditySpecs,
  ExchangeRates,
  InquiriesInboxItem,
  Inquiry,
  Listing,
  ListingDetail,
  ListingFilters,
  Organization,
  QualityVerification,
  Shipment,
  ShipmentEvent,
  ShipmentStage,
  UserRole,
  VerificationStatus,
} from '../types';
import type { NewInquiryPayload, NewListingPayload } from '../lib/marketplace';

// Session token held strictly in memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...init,
    headers,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export function createDemoSession(
  role: UserRole,
  orgId?: number,
): Promise<{ token: string; user: AuthUser }> {
  return requestJson<{ token: string; user: AuthUser }>('/api/auth/demo-session', {
    method: 'POST',
    body: JSON.stringify({ role, org_id: orgId }),
  });
}

export function fetchRatesConfig(): Promise<ExchangeRates & { appBaseUrl: string }> {
  return requestJson<ExchangeRates & { appBaseUrl: string }>('/api/config/rates');
}

export function fetchOrganizations(): Promise<Organization[]> {
  return requestJson<Organization[]>('/api/organizations');
}

export function verifyOrganization(
  orgId: number,
  verification_status: VerificationStatus,
): Promise<Organization> {
  return requestJson<Organization>(`/api/organizations/${orgId}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ verification_status }),
  });
}

export function fetchListings(filters?: Partial<ListingFilters>): Promise<Listing[]> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.category && filters.category !== 'all') params.set('category', filters.category);
    if (filters.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters.tag && filters.tag !== 'all') params.set('tag', filters.tag);
    if (filters.origin && filters.origin !== 'all') params.set('origin', filters.origin);
    if (filters.q) params.set('q', filters.q);
    if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
      params.set('minPrice', String(filters.minPrice));
    }
    if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
      params.set('maxPrice', String(filters.maxPrice));
    }
    if (typeof filters.minQty === 'number' && !Number.isNaN(filters.minQty)) {
      params.set('minQty', String(filters.minQty));
    }
    if (filters.sort) params.set('sort', filters.sort);
  }
  const qs = params.toString();
  return requestJson<Listing[]>(`/api/listings${qs ? `?${qs}` : ''}`);
}

export function fetchListingDetail(id: number): Promise<ListingDetail> {
  return requestJson<ListingDetail>(`/api/listings/${id}`);
}

export function fetchVerifyLot(lotId: number): Promise<{
  lot_id: number;
  title: string;
  variety: string;
  category: Listing['category'];
  origin_location: string;
  destination_location: string;
  commercial_terms: string;
  organization: Organization;
  quality_verification: QualityVerification;
}> {
  return requestJson(`/api/verify/${lotId}`);
}

export function createListing(payload: NewListingPayload): Promise<Listing> {
  return requestJson<Listing>('/api/listings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateQualityVerification(
  listingId: number,
  payload: Partial<{
    inspector_or_source: string;
    harvest_date: string;
    grade_spec: string;
    packaging_spec: string;
    storage_temp_c: string;
    moisture_or_brix: string;
    cert_tags: string[];
    commodity_specs: CommoditySpecs;
    verification_status: VerificationStatus;
    notes: string;
  }>,
): Promise<QualityVerification> {
  return requestJson<QualityVerification>(`/api/listings/${listingId}/quality`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchInquiriesInbox(): Promise<InquiriesInboxItem[]> {
  return requestJson<InquiriesInboxItem[]>('/api/inquiries');
}

export function createInquiry(listingId: number, payload: NewInquiryPayload): Promise<Inquiry> {
  return requestJson<Inquiry>(`/api/listings/${listingId}/inquiries`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function acceptInquiryAndCreateShipment(
  inquiryId: number,
  transport_mode?: string,
): Promise<{ tracking_code: string; shipment: Shipment }> {
  return requestJson<{ tracking_code: string; shipment: Shipment }>(
    `/api/inquiries/${inquiryId}/accept`,
    {
      method: 'POST',
      body: JSON.stringify({ transport_mode }),
    },
  );
}

export function fetchShipments(): Promise<Shipment[]> {
  return requestJson<Shipment[]>('/api/shipments');
}

export function fetchShipmentByCode(trackingCode: string): Promise<Shipment> {
  return requestJson<Shipment>(`/api/shipments/${encodeURIComponent(trackingCode)}`);
}

export function addShipmentEvent(
  shipmentId: number,
  payload: {
    status: ShipmentStage;
    location: string;
    description: string;
    is_exception: boolean;
  },
): Promise<ShipmentEvent> {
  return requestJson<ShipmentEvent>(`/api/shipments/${shipmentId}/events`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
