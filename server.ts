import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase } from './server/db';
import {
  DEMO_ACCOUNTS,
  requireAuth,
  requireRole,
  signAuthToken,
  type AuthenticatedRequest,
} from './server/auth';
import { createRateLimiter, sendError } from './server/rateLimit';
import {
  CATEGORY_IMAGES,
  SHIPMENT_STAGES,
  canAcceptInquiry,
  canApproveQualityStatus,
  canEditQualitySpecs,
  canPostListingType,
  determineInitialQualityStatus,
  filterAndSortListings,
  generateTrackingCode,
  validateInquiryInput,
  validateListingInput,
} from './src/lib/marketplace';
import type {
  AuditLogEntry,
  Category,
  CommoditySpecs,
  Listing,
  ListingFilters,
  Organization,
  PriorityTag,
  QualityVerification,
  Shipment,
  ShipmentEvent,
  ShipmentStage,
  TradeType,
  UserRole,
  VerificationStatus,
} from './src/types';

initDatabase();

function parseQualityRow(row: Record<string, unknown>): QualityVerification {
  return {
    id: Number(row.id),
    listing_id: Number(row.listing_id),
    inspector_or_source: String(row.inspector_or_source),
    harvest_date: String(row.harvest_date),
    grade_spec: String(row.grade_spec),
    packaging_spec: String(row.packaging_spec),
    storage_temp_c: String(row.storage_temp_c),
    moisture_or_brix: String(row.moisture_or_brix),
    cert_tags: JSON.parse(String(row.cert_tags || '[]')) as string[],
    commodity_specs: JSON.parse(String(row.commodity_specs || '{}')) as CommoditySpecs,
    verification_status: String(row.verification_status) as VerificationStatus,
    verified_at: row.verified_at ? String(row.verified_at) : null,
    notes: String(row.notes || ''),
    audit_log: JSON.parse(String(row.audit_log || '[]')) as AuditLogEntry[],
  };
}

function hydrateListings(): Listing[] {
  const rows = db
    .prepare(`
      SELECT
        l.*,
        o.name as org_name,
        o.org_type as org_type,
        o.region_country as org_region,
        o.verification_status as org_verification,
        o.contact_info as org_contact,
        (SELECT COUNT(*) FROM inquiries i WHERE i.listing_id = l.id) as inquiry_count
      FROM listings l
      JOIN users_organizations o ON o.id = l.org_id
      ORDER BY l.created_at DESC
    `)
    .all() as Record<string, unknown>[];

  const qualityRows = db
    .prepare('SELECT * FROM quality_verifications')
    .all() as Record<string, unknown>[];
  const qualityMap = new Map<number, QualityVerification>();
  for (const q of qualityRows) {
    const parsed = parseQualityRow(q);
    qualityMap.set(parsed.listing_id, parsed);
  }

  return rows.map((r) => ({
    id: Number(r.id),
    org_id: Number(r.org_id),
    type: String(r.type) as TradeType,
    category: String(r.category) as Category,
    title: String(r.title),
    variety: String(r.variety),
    description: String(r.description),
    price_amount: Number(r.price_amount),
    currency: String(r.currency) as 'USD' | 'EUR' | 'DZD',
    unit: String(r.unit) as Listing['unit'],
    min_quantity: Number(r.min_quantity),
    available_quantity: Number(r.available_quantity),
    origin_location: String(r.origin_location),
    destination_location: String(r.destination_location),
    commercial_terms: String(r.commercial_terms),
    priority_tag: String(r.priority_tag) as PriorityTag,
    status: String(r.status) as Listing['status'],
    image_url: r.image_url ? String(r.image_url) : CATEGORY_IMAGES[String(r.category) as Category],
    created_at: String(r.created_at),
    inquiry_count: Number(r.inquiry_count ?? 0),
    organization: {
      id: Number(r.org_id),
      name: String(r.org_name),
      org_type: String(r.org_type) as Organization['org_type'],
      region_country: String(r.org_region),
      verification_status: String(r.org_verification) as VerificationStatus,
      contact_info: String(r.org_contact),
    },
    quality_verification: qualityMap.get(Number(r.id)),
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const listingRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    keyPrefix: 'create-listing',
  });
  const inquiryRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 35,
    keyPrefix: 'create-inquiry',
  });

  // Health check for Docker / load balancers
  app.get('/api/health', (_req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    } catch {
      sendError(res, 500, 'DB_UNAVAILABLE', 'Database healthcheck failed');
    }
  });

  // Default exchange rates config
  app.get('/api/config/rates', (_req, res) => {
    const eurRate = Number(process.env.DEFAULT_RATE_EUR_PER_USD) || 0.92;
    const dzdRate = Number(process.env.DEFAULT_RATE_DZD_PER_USD) || 134.5;
    res.json({
      USD: 1,
      EUR: eurRate,
      DZD: dzdRate,
      appBaseUrl: process.env.APP_BASE_URL || process.env.APP_URL || '',
    });
  });

  // Demo Role Switcher auth session issuer (signs HMAC-SHA256 bearer token)
  app.post('/api/auth/demo-session', (req, res) => {
    const role = String(req.body?.role || '') as UserRole;
    if (!DEMO_ACCOUNTS[role]) {
      sendError(res, 400, 'INVALID_ROLE', 'Requested role is not recognized.');
      return;
    }
    const baseAccount = { ...DEMO_ACCOUNTS[role] };
    if (req.body?.org_id && (role === 'seller_producer' || role === 'buyer_importer')) {
      const requestedOrgId = Number(req.body.org_id);
      const org = db
        .prepare('SELECT id, name FROM users_organizations WHERE id = ?')
        .get(requestedOrgId) as { id: number; name: string } | undefined;
      if (org) {
        baseAccount.org_id = org.id;
        baseAccount.org_name = org.name;
      }
    }
    const token = signAuthToken(baseAccount);
    res.json({ token, user: baseAccount });
  });

  // Organizations
  app.get('/api/organizations', (_req, res) => {
    const orgs = db.prepare('SELECT * FROM users_organizations ORDER BY id ASC').all();
    res.json(orgs);
  });

  // Admin: verify or update organization status
  app.patch(
    '/api/organizations/:id/verify',
    requireRole('admin_logistics'),
    (req: AuthenticatedRequest, res) => {
      const orgId = Number(req.params.id);
      const status = String(req.body?.verification_status || '') as VerificationStatus;
      if (!['verified', 'pending', 'unverified'].includes(status)) {
        sendError(res, 400, 'INVALID_STATUS', 'Verification status must be verified, pending, or unverified.');
        return;
      }
      const existing = db
        .prepare('SELECT * FROM users_organizations WHERE id = ?')
        .get(orgId);
      if (!existing) {
        sendError(res, 404, 'ORG_NOT_FOUND', 'Organization not found.');
        return;
      }
      db.prepare('UPDATE users_organizations SET verification_status = ? WHERE id = ?').run(
        status,
        orgId,
      );
      const updated = db.prepare('SELECT * FROM users_organizations WHERE id = ?').get(orgId);
      res.json(updated);
    },
  );

  // Listings collection with filtering & sorting
  app.get('/api/listings', (req, res) => {
    const allListings = hydrateListings();
    const filters: ListingFilters = {
      category: (req.query.category as ListingFilters['category']) || 'all',
      type: (req.query.type as ListingFilters['type']) || 'all',
      tag: (req.query.tag as ListingFilters['tag']) || 'all',
      origin: (req.query.origin as string) || 'all',
      q: (req.query.q as string) || '',
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      minQty: req.query.minQty ? Number(req.query.minQty) : undefined,
      sort: (req.query.sort as ListingFilters['sort']) || 'newest',
    };
    const filtered = filterAndSortListings(allListings, filters);
    res.json(filtered);
  });

  // Public read-only QR Quality Passport verification endpoint
  app.get('/api/verify/:lotId', (req, res) => {
    const lotId = Number(req.params.lotId);
    if (!Number.isInteger(lotId) || lotId <= 0) {
      sendError(res, 400, 'INVALID_LOT_ID', 'Invalid lot ID');
      return;
    }
    const listing = hydrateListings().find((l) => l.id === lotId);
    if (!listing || !listing.quality_verification) {
      sendError(res, 404, 'LOT_NOT_FOUND', 'Lot passport not found');
      return;
    }
    res.json({
      lot_id: listing.id,
      title: listing.title,
      variety: listing.variety,
      category: listing.category,
      origin_location: listing.origin_location,
      destination_location: listing.destination_location,
      commercial_terms: listing.commercial_terms,
      organization: listing.organization,
      quality_verification: listing.quality_verification,
    });
  });

  // Listing detail + quality verification + inquiries + summary metrics
  app.get('/api/listings/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'INVALID_LISTING_ID', 'Invalid listing ID');
      return;
    }

    const listings = hydrateListings();
    const listing = listings.find((l) => l.id === id);
    if (!listing) {
      sendError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found');
      return;
    }

    const inquiries = db
      .prepare(`
        SELECT i.*, o.name as sender_org_name, o.region_country as sender_region, s.tracking_code as tracking_code
        FROM inquiries i
        JOIN users_organizations o ON o.id = i.sender_org_id
        LEFT JOIN shipments s ON s.id = i.shipment_id
        WHERE i.listing_id = ?
        ORDER BY i.created_at DESC
      `)
      .all(id) as Record<string, unknown>[];

    const highestOffered =
      inquiries.length > 0
        ? Math.max(...inquiries.map((inq) => Number(inq.offered_price)))
        : null;
    const totalRequested = inquiries.reduce(
      (sum, inq) => sum + Number(inq.requested_quantity),
      0,
    );

    res.json({
      ...listing,
      inquiries: inquiries.map((inq) => ({
        id: Number(inq.id),
        listing_id: Number(inq.listing_id),
        sender_org_id: Number(inq.sender_org_id),
        sender_org_name: String(inq.sender_org_name),
        sender_region: String(inq.sender_region),
        offered_price: Number(inq.offered_price),
        requested_quantity: Number(inq.requested_quantity),
        message: String(inq.message),
        status: String(inq.status),
        shipment_id: inq.shipment_id ? Number(inq.shipment_id) : null,
        tracking_code: inq.tracking_code ? String(inq.tracking_code) : null,
        created_at: String(inq.created_at),
      })),
      summary_metrics: {
        inquiry_count: inquiries.length,
        highest_offered_price: highestOffered,
        total_requested_volume: totalRequested,
      },
    });
  });

  // Create new Sell Offer or Buy Request (RBAC + Rate Limited + Auto Quality Linking)
  app.post(
    '/api/listings',
    listingRateLimiter,
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const body = req.body ?? {};
      const tradeType = String(body.type || '') as TradeType;
      if (!['sell', 'wanted'].includes(tradeType)) {
        sendError(res, 400, 'INVALID_TRADE_TYPE', 'Listing type must be sell or wanted.');
        return;
      }

      if (!canPostListingType(user.role, tradeType)) {
        sendError(
          res,
          403,
          'FORBIDDEN_ROLE',
          `Role "${user.role}" cannot publish "${tradeType}" listings.`,
        );
        return;
      }

      const effectiveOrgId =
        user.role === 'admin_logistics' || !user.org_id
          ? Number(body.org_id)
          : user.org_id;

      const parsedInput = {
        ...body,
        org_id: effectiveOrgId,
        type: tradeType,
        price_amount: Number(body.price_amount),
        min_quantity: Number(body.min_quantity),
        available_quantity: Number(body.available_quantity),
      };

      const errors = validateListingInput(parsedInput);
      if (Object.keys(errors).length > 0) {
        sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);
        return;
      }

      const orgExists = db
        .prepare('SELECT id FROM users_organizations WHERE id = ?')
        .get(parsedInput.org_id);
      if (!orgExists) {
        sendError(res, 400, 'ORG_NOT_FOUND', 'Organization not found');
        return;
      }

      const now = new Date().toISOString();
      const imageUrl = CATEGORY_IMAGES[parsedInput.category as Category] || CATEGORY_IMAGES.other;

      const result = db
        .prepare(`
          INSERT INTO listings (
            org_id, type, category, title, variety, description,
            price_amount, currency, unit, min_quantity, available_quantity,
            origin_location, destination_location, commercial_terms,
            priority_tag, status, image_url, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
        `)
        .run(
          parsedInput.org_id,
          parsedInput.type,
          parsedInput.category,
          parsedInput.title.trim(),
          parsedInput.variety.trim(),
          parsedInput.description.trim(),
          parsedInput.price_amount,
          parsedInput.currency || 'USD',
          parsedInput.unit || 'kg',
          parsedInput.min_quantity,
          parsedInput.available_quantity,
          parsedInput.origin_location.trim(),
          parsedInput.destination_location.trim(),
          parsedInput.commercial_terms.trim(),
          parsedInput.priority_tag || 'standard',
          imageUrl,
          now,
        );

      const listingId = Number(result.lastInsertRowid);
      const certTags = Array.isArray(body.cert_tags) ? body.cert_tags : [];
      const commoditySpecs: CommoditySpecs =
        body.commodity_specs && typeof body.commodity_specs === 'object'
          ? body.commodity_specs
          : {};

      const initialQualityStatus = determineInitialQualityStatus({
        harvest_date: body.harvest_date,
        moisture_or_brix: body.moisture_or_brix,
        cert_tags: certTags,
        commodity_specs: commoditySpecs,
      });

      const initialAudit: AuditLogEntry[] = [
        {
          timestamp: now,
          actor: user.name,
          action:
            initialQualityStatus === 'pending'
              ? 'Lot Registered (Pending Inspection)'
              : 'Lot Registered (Self-Declared)',
          notes:
            initialQualityStatus === 'pending'
              ? 'Initial harvest and lab parameters submitted for quality inspector audit.'
              : 'Published without lab/harvest data; marked unverified until specs provided.',
        },
      ];

      db.prepare(`
        INSERT INTO quality_verifications (
          listing_id, inspector_or_source, harvest_date, grade_spec, packaging_spec,
          storage_temp_c, moisture_or_brix, cert_tags, commodity_specs,
          verification_status, verified_at, notes, audit_log
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
      `).run(
        listingId,
        initialQualityStatus === 'pending'
          ? 'Submitted for Inspection'
          : 'Self-Declared · No Lab Data',
        String(body.harvest_date || ''),
        String(body.grade_spec || 'Commercial Grade I'),
        String(body.packaging_spec || 'Standard Export Crates / Pallets'),
        String(body.storage_temp_c || 'Ambient / Cold Chain Available'),
        String(body.moisture_or_brix || 'Per Export Standard'),
        JSON.stringify(certTags),
        JSON.stringify(commoditySpecs),
        initialQualityStatus,
        initialQualityStatus === 'pending'
          ? 'Auto-linked from wizard with harvest/commodity specifications; queued for verification.'
          : 'Auto-linked from wizard with minimal specs; awaiting lab parameters.',
        JSON.stringify(initialAudit),
      );

      const created = hydrateListings().find((l) => l.id === listingId);
      res.status(201).json(created);
    },
  );

  // Update Quality Verification record (RBAC: seller own specs, quality_inspector & admin can verify)
  app.patch(
    '/api/listings/:id/quality',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const listingId = Number(req.params.id);
      const listing = db
        .prepare('SELECT id, org_id FROM listings WHERE id = ?')
        .get(listingId) as { id: number; org_id: number } | undefined;

      const existing = db
        .prepare('SELECT * FROM quality_verifications WHERE listing_id = ?')
        .get(listingId) as Record<string, unknown> | undefined;

      if (!listing || !existing) {
        sendError(res, 404, 'QUALITY_NOT_FOUND', 'Quality verification record not found');
        return;
      }

      if (!canEditQualitySpecs(user.role, user.org_id, listing.org_id)) {
        sendError(
          res,
          403,
          'FORBIDDEN_QUALITY_EDIT',
          'You are not authorized to modify quality records for this lot.',
        );
        return;
      }

      const body = req.body ?? {};
      const nextStatus = (body.verification_status ||
        existing.verification_status) as VerificationStatus;
      if (!['unverified', 'pending', 'verified'].includes(nextStatus)) {
        sendError(res, 400, 'INVALID_STATUS', 'Invalid verification status');
        return;
      }

      if (
        nextStatus !== existing.verification_status &&
        nextStatus === 'verified' &&
        !canApproveQualityStatus(user.role)
      ) {
        sendError(
          res,
          403,
          'FORBIDDEN_APPROVAL',
          'Only a Quality Inspector or Corridor Admin can mark a lot as Verified.',
        );
        return;
      }

      const now = new Date().toISOString();
      const verifiedAt = nextStatus === 'verified' ? now : null;
      const inspector = String(
        body.inspector_or_source ?? existing.inspector_or_source,
      ).trim();
      const gradeSpec = String(body.grade_spec ?? existing.grade_spec).trim();
      const packagingSpec = String(body.packaging_spec ?? existing.packaging_spec).trim();
      const storageTemp = String(body.storage_temp_c ?? existing.storage_temp_c).trim();
      const moistureOrBrix = String(body.moisture_or_brix ?? existing.moisture_or_brix).trim();
      const harvestDate = String(body.harvest_date ?? existing.harvest_date).trim();
      const notes = String(body.notes ?? existing.notes).trim();
      const certTags = Array.isArray(body.cert_tags)
        ? body.cert_tags
        : (JSON.parse(String(existing.cert_tags || '[]')) as string[]);
      const commoditySpecs =
        body.commodity_specs && typeof body.commodity_specs === 'object'
          ? body.commodity_specs
          : (JSON.parse(String(existing.commodity_specs || '{}')) as CommoditySpecs);

      const prevLog = JSON.parse(String(existing.audit_log || '[]')) as AuditLogEntry[];
      const actionLabel =
        nextStatus === 'verified'
          ? 'Marked Verified'
          : nextStatus === 'pending'
            ? 'Updated / Pending Inspection'
            : 'Marked Self-Declared';

      const newLogEntry: AuditLogEntry = {
        timestamp: now,
        actor: `${user.name}`,
        action: actionLabel,
        notes: notes || `Updated grade (${gradeSpec}) & storage (${storageTemp}).`,
      };

      const updatedLog = [newLogEntry, ...prevLog];

      db.prepare(`
        UPDATE quality_verifications
        SET inspector_or_source = ?,
            harvest_date = ?,
            grade_spec = ?,
            packaging_spec = ?,
            storage_temp_c = ?,
            moisture_or_brix = ?,
            cert_tags = ?,
            commodity_specs = ?,
            verification_status = ?,
            verified_at = ?,
            notes = ?,
            audit_log = ?
        WHERE listing_id = ?
      `).run(
        inspector,
        harvestDate,
        gradeSpec,
        packagingSpec,
        storageTemp,
        moistureOrBrix,
        JSON.stringify(certTags),
        JSON.stringify(commoditySpecs),
        nextStatus,
        verifiedAt,
        notes,
        JSON.stringify(updatedLog),
        listingId,
      );

      const updatedRow = db
        .prepare('SELECT * FROM quality_verifications WHERE listing_id = ?')
        .get(listingId) as Record<string, unknown>;
      res.json(parseQualityRow(updatedRow));
    },
  );

  // Inquiries Inbox (management view)
  app.get('/api/inquiries', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const rows = db
      .prepare(`
        SELECT
          i.*,
          l.title as listing_title,
          l.type as listing_type,
          l.category as listing_category,
          l.currency as listing_currency,
          l.unit as listing_unit,
          l.org_id as seller_org_id,
          l.origin_location,
          l.destination_location,
          so.name as seller_org_name,
          bo.name as sender_org_name,
          bo.region_country as sender_region,
          s.tracking_code as tracking_code
        FROM inquiries i
        JOIN listings l ON l.id = i.listing_id
        JOIN users_organizations so ON so.id = l.org_id
        JOIN users_organizations bo ON bo.id = i.sender_org_id
        LEFT JOIN shipments s ON s.id = i.shipment_id
        ORDER BY i.created_at DESC
      `)
      .all() as Record<string, unknown>[];

    const mapped = rows.map((r) => ({
      id: Number(r.id),
      listing_id: Number(r.listing_id),
      sender_org_id: Number(r.sender_org_id),
      sender_org_name: String(r.sender_org_name),
      sender_region: String(r.sender_region),
      offered_price: Number(r.offered_price),
      requested_quantity: Number(r.requested_quantity),
      message: String(r.message),
      status: String(r.status),
      shipment_id: r.shipment_id ? Number(r.shipment_id) : null,
      tracking_code: r.tracking_code ? String(r.tracking_code) : null,
      created_at: String(r.created_at),
      listing_title: String(r.listing_title),
      listing_type: String(r.listing_type),
      listing_category: String(r.listing_category),
      listing_currency: String(r.listing_currency),
      listing_unit: String(r.listing_unit),
      seller_org_id: Number(r.seller_org_id),
      seller_org_name: String(r.seller_org_name),
      origin_location: String(r.origin_location),
      destination_location: String(r.destination_location),
    }));

    // Filter to relevant counterparties for buyer/seller roles while letting admin/inspector see overview
    if (user.role === 'buyer_importer' && user.org_id) {
      res.json(mapped.filter((m) => m.sender_org_id === user.org_id || m.seller_org_id === user.org_id));
      return;
    }
    res.json(mapped);
  });

  // Submit commercial inquiry / quote (Rate Limited + RBAC)
  app.post(
    '/api/listings/:id/inquiries',
    inquiryRateLimiter,
    requireRole('buyer_importer', 'seller_producer', 'admin_logistics'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const listingId = Number(req.params.id);
      const listing = db
        .prepare('SELECT id, min_quantity FROM listings WHERE id = ?')
        .get(listingId) as { id: number; min_quantity: number } | undefined;

      if (!listing) {
        sendError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found');
        return;
      }

      const body = req.body ?? {};
      const effectiveSenderOrgId =
        user.role === 'admin_logistics' || !user.org_id
          ? Number(body.sender_org_id)
          : user.org_id;

      const payload = {
        sender_org_id: effectiveSenderOrgId,
        offered_price: Number(body.offered_price),
        requested_quantity: Number(body.requested_quantity),
        message: String(body.message || ''),
      };

      const errors = validateInquiryInput(payload, listing.min_quantity);
      if (Object.keys(errors).length > 0) {
        sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);
        return;
      }

      const now = new Date().toISOString();
      const result = db
        .prepare(`
          INSERT INTO inquiries (listing_id, sender_org_id, offered_price, requested_quantity, message, status, created_at)
          VALUES (?, ?, ?, ?, ?, 'open', ?)
        `)
        .run(
          listingId,
          payload.sender_org_id,
          payload.offered_price,
          payload.requested_quantity,
          payload.message.trim(),
          now,
        );

      const created = db
        .prepare(`
          SELECT i.*, o.name as sender_org_name, o.region_country as sender_region
          FROM inquiries i
          JOIN users_organizations o ON o.id = i.sender_org_id
          WHERE i.id = ?
        `)
        .get(Number(result.lastInsertRowid));

      res.status(201).json(created);
    },
  );

  // Accept Offer & Create Shipment (Automated Workflow Linking)
  app.post(
    '/api/inquiries/:id/accept',
    requireRole('seller_producer', 'admin_logistics'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const inquiryId = Number(req.params.id);

      const inquiry = db
        .prepare(`
          SELECT i.*, l.org_id as seller_org_id, l.origin_location, l.destination_location, l.title as listing_title, l.unit
          FROM inquiries i
          JOIN listings l ON l.id = i.listing_id
          WHERE i.id = ?
        `)
        .get(inquiryId) as Record<string, unknown> | undefined;

      if (!inquiry) {
        sendError(res, 404, 'INQUIRY_NOT_FOUND', 'Inquiry not found');
        return;
      }

      const sellerOrgId = Number(inquiry.seller_org_id);
      if (!canAcceptInquiry(user.role, user.org_id, sellerOrgId)) {
        sendError(
          res,
          403,
          'FORBIDDEN_ACCEPT',
          'Only the listing owner or Corridor Admin can accept this offer.',
        );
        return;
      }

      if (inquiry.status === 'accepted' && inquiry.shipment_id) {
        const existingShipment = db
          .prepare('SELECT * FROM shipments WHERE id = ?')
          .get(Number(inquiry.shipment_id));
        res.json({ inquiry, shipment: existingShipment });
        return;
      }

      const now = new Date();
      const eta = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString();
      const nowIso = now.toISOString();

      const maxIdRow = db
        .prepare('SELECT COALESCE(MAX(id), 0) as maxId FROM shipments')
        .get() as { maxId: number };
      const trackingCode = generateTrackingCode(1000 + Number(maxIdRow.maxId) + 1);
      const transportMode =
        String(req.body?.transport_mode || '').trim() ||
        'Refrigerated Reefer Freight (Controlled Temp)';

      const shipResult = db
        .prepare(`
          INSERT INTO shipments (
            listing_id, buyer_org_id, seller_org_id, tracking_code, transport_mode,
            origin_hub, destination_hub, current_status, eta_at, has_exception, exception_note, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Order Confirmed', ?, 0, NULL, ?)
        `)
        .run(
          Number(inquiry.listing_id),
          Number(inquiry.sender_org_id),
          sellerOrgId,
          trackingCode,
          transportMode,
          String(inquiry.origin_location),
          String(inquiry.destination_location),
          eta,
          nowIso,
        );

      const shipmentId = Number(shipResult.lastInsertRowid);

      db.prepare(`
        INSERT INTO shipment_events (shipment_id, status, location, description, is_exception, occurred_at)
        VALUES (?, 'Order Confirmed', ?, ?, 0, ?)
      `).run(
        shipmentId,
        String(inquiry.origin_location),
        `Offer accepted for ${Number(inquiry.requested_quantity).toLocaleString('en-US')} ${String(inquiry.unit)} (${String(inquiry.listing_title)}). Commercial order confirmed by ${user.name}.`,
        nowIso,
      );

      db.prepare("UPDATE inquiries SET status = 'accepted', shipment_id = ? WHERE id = ?").run(
        shipmentId,
        inquiryId,
      );

      const createdShipment = db
        .prepare('SELECT * FROM shipments WHERE id = ?')
        .get(shipmentId);

      res.status(201).json({
        tracking_code: trackingCode,
        shipment: createdShipment,
      });
    },
  );

  // List all active shipments
  app.get('/api/shipments', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT
          s.*,
          l.title as listing_title,
          l.category as listing_category,
          b.name as buyer_name,
          sel.name as seller_name
        FROM shipments s
        JOIN listings l ON l.id = s.listing_id
        JOIN users_organizations b ON b.id = s.buyer_org_id
        JOIN users_organizations sel ON sel.id = s.seller_org_id
        ORDER BY s.updated_at DESC
      `)
      .all() as Record<string, unknown>[];

    const shipments: Shipment[] = rows.map((r) => ({
      id: Number(r.id),
      listing_id: Number(r.listing_id),
      buyer_org_id: Number(r.buyer_org_id),
      seller_org_id: Number(r.seller_org_id),
      tracking_code: String(r.tracking_code),
      transport_mode: String(r.transport_mode),
      origin_hub: String(r.origin_hub),
      destination_hub: String(r.destination_hub),
      current_status: String(r.current_status) as ShipmentStage,
      eta_at: String(r.eta_at),
      has_exception: Boolean(r.has_exception),
      exception_note: r.exception_note ? String(r.exception_note) : null,
      updated_at: String(r.updated_at),
      listing_title: String(r.listing_title),
      listing_category: String(r.listing_category) as Category,
      buyer_name: String(r.buyer_name),
      seller_name: String(r.seller_name),
    }));

    res.json(shipments);
  });

  // Get shipment by trackingCode with full event timeline
  app.get('/api/shipments/:trackingCode', (req, res) => {
    const code = req.params.trackingCode.trim().toUpperCase();
    const r = db
      .prepare(`
        SELECT
          s.*,
          l.title as listing_title,
          l.category as listing_category,
          b.name as buyer_name,
          sel.name as seller_name
        FROM shipments s
        JOIN listings l ON l.id = s.listing_id
        JOIN users_organizations b ON b.id = s.buyer_org_id
        JOIN users_organizations sel ON sel.id = s.seller_org_id
        WHERE UPPER(s.tracking_code) = ?
      `)
      .get(code) as Record<string, unknown> | undefined;

    if (!r) {
      sendError(res, 404, 'SHIPMENT_NOT_FOUND', `No shipment found for tracking code ${code}`);
      return;
    }

    const eventsRows = db
      .prepare('SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY occurred_at ASC, id ASC')
      .all(Number(r.id)) as Record<string, unknown>[];

    const events: ShipmentEvent[] = eventsRows.map((ev) => ({
      id: Number(ev.id),
      shipment_id: Number(ev.shipment_id),
      status: String(ev.status) as ShipmentStage,
      location: String(ev.location),
      description: String(ev.description),
      is_exception: Boolean(ev.is_exception),
      occurred_at: String(ev.occurred_at),
    }));

    res.json({
      id: Number(r.id),
      listing_id: Number(r.listing_id),
      buyer_org_id: Number(r.buyer_org_id),
      seller_org_id: Number(r.seller_org_id),
      tracking_code: String(r.tracking_code),
      transport_mode: String(r.transport_mode),
      origin_hub: String(r.origin_hub),
      destination_hub: String(r.destination_hub),
      current_status: String(r.current_status) as ShipmentStage,
      eta_at: String(r.eta_at),
      has_exception: Boolean(r.has_exception),
      exception_note: r.exception_note ? String(r.exception_note) : null,
      updated_at: String(r.updated_at),
      listing_title: String(r.listing_title),
      listing_category: String(r.listing_category) as Category,
      buyer_name: String(r.buyer_name),
      seller_name: String(r.seller_name),
      events,
    });
  });

  // Append shipment milestone event (RBAC: admin_logistics only)
  app.post(
    '/api/shipments/:id/events',
    requireRole('admin_logistics'),
    (req: AuthenticatedRequest, res) => {
      const shipmentId = Number(req.params.id);
      const shipment = db
        .prepare('SELECT * FROM shipments WHERE id = ?')
        .get(shipmentId) as Record<string, unknown> | undefined;

      if (!shipment) {
        sendError(res, 404, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
        return;
      }

      const body = req.body ?? {};
      const status = String(body.status || '') as ShipmentStage;
      const location = String(body.location || '').trim();
      const description = String(body.description || '').trim();
      const isException = Boolean(body.is_exception);

      if (!SHIPMENT_STAGES.includes(status)) {
        sendError(res, 400, 'INVALID_STAGE', 'Invalid shipment stage');
        return;
      }
      if (location.length < 2 || description.length < 5) {
        sendError(
          res,
          400,
          'VALIDATION_ERROR',
          'Location and milestone description are required',
        );
        return;
      }

      const now = new Date().toISOString();
      const evResult = db
        .prepare(`
          INSERT INTO shipment_events (shipment_id, status, location, description, is_exception, occurred_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(shipmentId, status, location, description, isException ? 1 : 0, now);

      db.prepare(`
        UPDATE shipments
        SET current_status = ?,
            has_exception = ?,
            exception_note = ?,
            updated_at = ?
        WHERE id = ?
      `).run(
        status,
        isException ? 1 : 0,
        isException ? description : null,
        now,
        shipmentId,
      );

      const createdEvent = db
        .prepare('SELECT * FROM shipment_events WHERE id = ?')
        .get(Number(evResult.lastInsertRowid)) as Record<string, unknown>;

      res.status(201).json({
        id: Number(createdEvent.id),
        shipment_id: Number(createdEvent.shipment_id),
        status: String(createdEvent.status),
        location: String(createdEvent.location),
        description: String(createdEvent.description),
        is_exception: Boolean(createdEvent.is_exception),
        occurred_at: String(createdEvent.occurred_at),
      });
    },
  );

  // Vite middleware in dev, static dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gram marketplace server running on http://localhost:${PORT}`);
  });
}

startServer();
