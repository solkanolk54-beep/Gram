import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedDatabase } from './seed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'gram.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users_organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      org_type TEXT NOT NULL CHECK (org_type IN ('grower', 'processor', 'wholesaler', 'exporter', 'buyer')),
      region_country TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
      contact_info TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id INTEGER NOT NULL REFERENCES users_organizations(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('sell', 'wanted')),
      category TEXT NOT NULL CHECK (category IN ('fruit', 'vegetables', 'preserves', 'other')),
      title TEXT NOT NULL,
      variety TEXT NOT NULL,
      description TEXT NOT NULL,
      price_amount REAL NOT NULL,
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
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quality_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL UNIQUE REFERENCES listings(id) ON DELETE CASCADE,
      inspector_or_source TEXT NOT NULL,
      harvest_date TEXT NOT NULL,
      grade_spec TEXT NOT NULL,
      packaging_spec TEXT NOT NULL,
      storage_temp_c TEXT NOT NULL,
      moisture_or_brix TEXT NOT NULL,
      cert_tags TEXT NOT NULL DEFAULT '[]',
      commodity_specs TEXT NOT NULL DEFAULT '{}',
      verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
      verified_at TEXT,
      notes TEXT NOT NULL DEFAULT '',
      audit_log TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      buyer_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
      seller_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
      tracking_code TEXT NOT NULL UNIQUE,
      transport_mode TEXT NOT NULL,
      origin_hub TEXT NOT NULL,
      destination_hub TEXT NOT NULL,
      current_status TEXT NOT NULL,
      eta_at TEXT NOT NULL,
      has_exception INTEGER NOT NULL DEFAULT 0,
      exception_note TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shipment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      is_exception INTEGER NOT NULL DEFAULT 0,
      occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      sender_org_id INTEGER NOT NULL REFERENCES users_organizations(id),
      offered_price REAL NOT NULL,
      requested_quantity INTEGER NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      shipment_id INTEGER REFERENCES shipments(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe migrations for pre-existing database files
  ensureColumn('quality_verifications', 'commodity_specs', "TEXT NOT NULL DEFAULT '{}'");
  ensureColumn('inquiries', 'shipment_id', 'INTEGER REFERENCES shipments(id)');

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users_organizations').get() as { cnt: number };
  if (countRow.cnt === 0) {
    seedDatabase(db);
  } else {
    // Backfill commodity_specs for existing seeded rows if empty
    const emptySpecs = db
      .prepare("SELECT q.id, l.category FROM quality_verifications q JOIN listings l ON l.id = q.listing_id WHERE q.commodity_specs = '{}' OR q.commodity_specs IS NULL")
      .all() as { id: number; category: string }[];
    if (emptySpecs.length > 0) {
      const updateSpec = db.prepare('UPDATE quality_verifications SET commodity_specs = ? WHERE id = ?');
      for (const row of emptySpecs) {
        const fallback =
          row.category === 'other'
            ? { acidity_pct: '0.29%', peroxide_value: '6.4 meq O2/kg', press_method: 'Cold Pressed (<24°C)', cultivar: 'Chemlal & Azeradj' }
            : row.category === 'preserves'
              ? { net_weight: '220 kg / drum', packaging_type: 'Aseptic Steel Drum', shelf_life_expiry: '2028-09-25', batch_code: 'ML-2026-B04' }
              : { calibration_size: '38–42 mm', brix_level: '18.5° Brix', moisture_pct: '18.5%', storage_temp_range: '2°C – 4°C', phyto_cert_ref: 'INPV-DZ-2026-884' };
        updateSpec.run(JSON.stringify(fallback), row.id);
      }
    }
  }
}
