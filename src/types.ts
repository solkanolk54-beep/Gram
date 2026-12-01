export type OrgType = 'grower' | 'processor' | 'wholesaler' | 'exporter' | 'buyer';

export type TradeType = 'sell' | 'wanted';

export type Category = 'fruit' | 'vegetables' | 'preserves' | 'other';

export type UnitType = 'kg' | 'ton' | 'box' | 'liter';

export type PriorityTag = 'standard' | 'urgent' | 'premium' | 'featured';

export type ListingStatus = 'active' | 'reserved' | 'closed';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type LanguageCode = 'en' | 'fr' | 'ar';

export type CurrencyCode = 'USD' | 'EUR' | 'DZD';

export interface ExchangeRates {
  USD: number;
  EUR: number;
  DZD: number;
}

export type UserRole =
  | 'seller_producer'
  | 'buyer_importer'
  | 'quality_inspector'
  | 'admin_logistics';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
  org_id: number | null;
  org_name: string;
}

export type ShipmentStage =
  | 'Order Confirmed'
  | 'Quality & Packing'
  | 'Dispatched'
  | 'Customs / Transit Checkpoints'
  | 'Delivered';

export interface Organization {
  id: number;
  name: string;
  org_type: OrgType;
  region_country: string;
  verification_status: VerificationStatus;
  contact_info: string;
}

export interface AuditLogEntry {
  timestamp: string;
  actor: string;
  action: string;
  notes: string;
}

export interface CommoditySpecs {
  // Olive Oil / Other
  acidity_pct?: string;
  peroxide_value?: string;
  press_method?: string;
  cultivar?: string;
  // Fruit & Vegetables
  calibration_size?: string;
  brix_level?: string;
  moisture_pct?: string;
  storage_temp_range?: string;
  phyto_cert_ref?: string;
  // Preserves
  net_weight?: string;
  packaging_type?: string;
  shelf_life_expiry?: string;
  batch_code?: string;
}

export interface QualityVerification {
  id: number;
  listing_id: number;
  inspector_or_source: string;
  harvest_date: string;
  grade_spec: string;
  packaging_spec: string;
  storage_temp_c: string;
  moisture_or_brix: string;
  cert_tags: string[];
  commodity_specs: CommoditySpecs;
  verification_status: VerificationStatus;
  verified_at: string | null;
  notes: string;
  audit_log: AuditLogEntry[];
}

export interface Inquiry {
  id: number;
  listing_id: number;
  sender_org_id: number;
  sender_org_name?: string;
  sender_region?: string;
  offered_price: number;
  requested_quantity: number;
  message: string;
  status: 'open' | 'accepted' | 'countered' | 'declined';
  shipment_id?: number | null;
  tracking_code?: string | null;
  created_at: string;
}

export interface InquiriesInboxItem extends Inquiry {
  listing_title: string;
  listing_type: TradeType;
  listing_category: Category;
  listing_currency: CurrencyCode;
  listing_unit: UnitType;
  seller_org_id: number;
  seller_org_name: string;
  origin_location: string;
  destination_location: string;
}

export interface Listing {
  id: number;
  org_id: number;
  type: TradeType;
  category: Category;
  title: string;
  variety: string;
  description: string;
  price_amount: number;
  currency: CurrencyCode;
  unit: UnitType;
  min_quantity: number;
  available_quantity: number;
  origin_location: string;
  destination_location: string;
  commercial_terms: string;
  priority_tag: PriorityTag;
  status: ListingStatus;
  image_url?: string;
  created_at: string;
  organization?: Organization;
  quality_verification?: QualityVerification;
  inquiry_count?: number;
}

export interface ListingDetail extends Listing {
  organization: Organization;
  quality_verification: QualityVerification;
  inquiries: Inquiry[];
  summary_metrics: {
    inquiry_count: number;
    highest_offered_price: number | null;
    total_requested_volume: number;
  };
}

export interface ShipmentEvent {
  id: number;
  shipment_id: number;
  status: ShipmentStage;
  location: string;
  description: string;
  is_exception: boolean;
  occurred_at: string;
}

export interface Shipment {
  id: number;
  listing_id: number;
  buyer_org_id: number;
  seller_org_id: number;
  tracking_code: string;
  transport_mode: string;
  origin_hub: string;
  destination_hub: string;
  current_status: ShipmentStage;
  eta_at: string;
  has_exception: boolean;
  exception_note: string | null;
  updated_at: string;
  listing_title?: string;
  listing_category?: Category;
  buyer_name?: string;
  seller_name?: string;
  events?: ShipmentEvent[];
}

export interface ListingFilters {
  category: Category | 'all';
  type: TradeType | 'all';
  tag: PriorityTag | 'all';
  origin: string;
  q: string;
  minPrice?: number;
  maxPrice?: number;
  minQty?: number;
  sort: 'newest' | 'urgency' | 'price_asc' | 'price_desc';
}
