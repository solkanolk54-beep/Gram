-- Gram B2B Wholesale & Export Agri-Food Marketplace
-- PostgreSQL-compatible Relational Schema

CREATE TABLE IF NOT EXISTS users_organizations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('grower', 'processor', 'wholesaler', 'exporter', 'buyer')),
  region_country TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  contact_info TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES users_organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('sell', 'wanted')),
  category TEXT NOT NULL CHECK (category IN ('fruit', 'vegetables', 'preserves', 'other')),
  title TEXT NOT NULL,
  variety TEXT NOT NULL,
  description TEXT NOT NULL,
  price_amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'EUR', 'DZD')),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'ton', 'box', 'liter')),
  min_quantity INTEGER NOT NULL,
  available_quantity INTEGER NOT NULL,
  origin_location TEXT NOT NULL,
  destination_location TEXT NOT NULL,
  commercial_terms TEXT NOT NULL,
  priority_tag TEXT NOT NULL DEFAULT 'standard' CHECK (priority_tag IN ('standard', 'urgent', 'premium', 'featured')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reserved', 'closed')),
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quality_verifications (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL UNIQUE REFERENCES listings(id) ON DELETE CASCADE,
  inspector_or_source TEXT NOT NULL,
  harvest_date TEXT NOT NULL,
  grade_spec TEXT NOT NULL,
  packaging_spec TEXT NOT NULL,
  storage_temp_c TEXT NOT NULL,
  moisture_or_brix TEXT NOT NULL,
  cert_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  commodity_specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  verified_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  audit_log JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS shipments (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
  seller_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
  tracking_code TEXT NOT NULL UNIQUE,
  transport_mode TEXT NOT NULL,
  origin_hub TEXT NOT NULL,
  destination_hub TEXT NOT NULL,
  current_status TEXT NOT NULL,
  eta_at TIMESTAMPTZ NOT NULL,
  has_exception BOOLEAN NOT NULL DEFAULT FALSE,
  exception_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shipment_events (
  id SERIAL PRIMARY KEY,
  shipment_id INTEGER NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  is_exception BOOLEAN NOT NULL DEFAULT FALSE,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  sender_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
  offered_price NUMERIC(12, 2) NOT NULL,
  requested_quantity INTEGER NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  shipment_id INTEGER REFERENCES shipments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
