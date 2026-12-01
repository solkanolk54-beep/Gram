import type { DatabaseSync } from 'node:sqlite';

export function seedDatabase(db: DatabaseSync): void {
  const insertOrg = db.prepare(`
    INSERT INTO users_organizations (name, org_type, region_country, verification_status, contact_info)
    VALUES (?, ?, ?, ?, ?)
  `);

  const orgs = [
    ['Domaine des Zibans', 'grower', 'Biskra, Algeria', 'verified', 'export@zibans-agro.dz · +213 33 54 18 90'],
    ['Coopérative Agricole Mitidja', 'grower', 'Blida, Algeria', 'verified', 'trade@mitidja-coop.dz · +213 25 41 22 10'],
    ['Setif Agro-Cold & Storage', 'wholesaler', 'Setif, Algeria', 'verified', 'desk@setif-cold.dz · +213 36 82 44 19'],
    ['Mila Conserverie & Transformation', 'processor', 'Mila, Algeria', 'verified', 'supply@mila-conserverie.dz · +213 31 47 09 33'],
    ['Kabylie Terroir Export', 'exporter', 'Béjaïa, Algeria', 'verified', 'logistics@kabylie-terroir.dz · +213 34 11 76 52'],
    ['Port de Marseille Négoce Frais', 'buyer', 'Marseille, France', 'verified', 'procurement@marseille-negoce.fr · +33 4 91 55 08 12'],
    ['Rotterdam Med-Produce B.V.', 'buyer', 'Rotterdam, Netherlands', 'verified', 'import@medproduce.nl · +31 10 489 33 20'],
  ];

  for (const org of orgs) {
    insertOrg.run(...org);
  }

  const insertListing = db.prepare(`
    INSERT INTO listings (
      org_id, type, category, title, variety, description,
      price_amount, currency, unit, min_quantity, available_quantity,
      origin_location, destination_location, commercial_terms,
      priority_tag, status, image_url, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const listings = [
    [
      1, 'sell', 'fruit',
      'Deglet Nour Dates — Branch Export Grade A',
      'Deglet Nour (Standard Branch)',
      'Hand-harvested Biskra oasis Deglet Nour on the stem. Moisture-controlled, fumigated, and palletized in 5kg telescopic export cartons for immediate reefer loading.',
      2.45, 'USD', 'kg', 1000, 24000,
      'Biskra, Algeria', 'Marseille / EU Export Ports',
      'FOB Algiers · L/C or 30% TT',
      'urgent', 'active', '/src/assets/images/cat_fruit_deglet_citrus_1795613690662.jpg',
      '2026-11-24T08:30:00Z',
    ],
    [
      2, 'sell', 'fruit',
      'Mitidja Clementines & Washington Navel Oranges',
      'Clementine Berkane / Navel',
      'Freshly harvested orchard citrus calibrated 1-3 (54-68mm), washed, food-grade waxed, and pre-cooled in 12kg ventilated wooden & cardboard crates.',
      0.88, 'EUR', 'kg', 2000, 45000,
      'Blida, Algeria', 'Algiers Port / Regional Hubs',
      'FOB Algiers · Reefer 4°C',
      'premium', 'active', '/src/assets/images/cat_fruit_deglet_citrus_1795613690662.jpg',
      '2026-11-23T14:15:00Z',
    ],
    [
      3, 'wanted', 'vegetables',
      'Fresh Ware Potatoes — Spunta & Bartina (45–70mm)',
      'Spunta / Bartina',
      'Regional cold-storage wholesaler seeking weekly contracted deliveries of clean, soil-free ware potatoes in 25kg polypropylene mesh bags or 1-ton big bags.',
      68, 'DZD', 'kg', 5000, 80000,
      'Ain Defla / Mascara, Algeria', 'Setif Cold Hub, Algeria',
      'DAP Setif · Payment on Weighbridge',
      'urgent', 'active', '/src/assets/images/cat_vegetables_produce_1795613690169.jpg',
      '2026-11-24T09:10:00Z',
    ],
    [
      4, 'sell', 'preserves',
      'Double-Concentrated Tomato Paste 28–30° Brix',
      'Rio Grande Processing Tomato',
      'Aseptic 220kg steel drums with food-grade inner liner bags. Natural deep red color (a/b >= 2.15), zero preservatives, ready for industrial repackers and export.',
      1.42, 'USD', 'kg', 4000, 36000,
      'Mila, Algeria', 'Valencia / Genoa / Tunis',
      'CIF Mediterranean Port',
      'featured', 'active', '/src/assets/images/cat_preserves_tomato_olives_1795613690997.jpg',
      '2026-11-22T11:45:00Z',
    ],
    [
      5, 'sell', 'other',
      'Kabyle Cold-Pressed Extra Virgin Olive Oil (<0.35% Acidity)',
      'Chemlal & Azeradj Blend',
      'First cold extraction at <24°C within 6 hours of harvest. Available in 500ml/750ml dark amber export glass or 1,000L food-grade IBC totes with COA.',
      6.80, 'EUR', 'liter', 500, 12500,
      'Béjaïa, Algeria', 'Marseille / Rotterdam / Gulf',
      'EXW Béjaïa or CIF Rotterdam',
      'premium', 'active', '/src/assets/images/cat_other_olive_oil_1795613690343.jpg',
      '2026-11-21T16:20:00Z',
    ],
    [
      6, 'wanted', 'preserves',
      'Brined Green Sigoise Olives — Bulk 200L Export Drums',
      'Sigoise Green (Caliber 160/180)',
      'French Mediterranean importer contracting 20ft FCL loads of whole and pitted Sigoise olives in 6% brine. Requires HACCP and microbiological COA.',
      2.15, 'EUR', 'kg', 8000, 32000,
      'Sig / Mascara / Mila, Algeria', 'Port of Marseille, France',
      'CIF Marseille · Net 15 Days',
      'featured', 'active', '/src/assets/images/cat_preserves_tomato_olives_1795613690997.jpg',
      '2026-11-23T10:00:00Z',
    ],
    [
      3, 'sell', 'vegetables',
      'Cured Red Onions & Early Roma Tomatoes — Palletized',
      'Rouge Amposta / Roma VF',
      'Dry-cured storage red onions (50–80mm) and firm field-grown Roma tomatoes graded for regional wholesale markets and foodservice distribution.',
      58, 'DZD', 'kg', 2500, 30000,
      'Ain Defla, Algeria', 'Algiers / Constantine / Setif',
      'EXW Ain Defla Packing House',
      'standard', 'active', '/src/assets/images/cat_vegetables_produce_1795613690169.jpg',
      '2026-11-20T09:00:00Z',
    ],
    [
      7, 'wanted', 'fruit',
      'Pitted Industrial & Paste-Grade Deglet Nour Dates',
      'Deglet Nour (Industrial Grade)',
      'Dutch food ingredients buyer sourcing 40ft container volumes of pitted/conditioned dates for bakery and snack manufacturing. Moisture target 16–18%.',
      2150, 'USD', 'ton', 18, 72,
      'Biskra / El Oued, Algeria', 'Port of Rotterdam, Netherlands',
      'CIF Rotterdam · SGS Pre-Shipment',
      'premium', 'active', '/src/assets/images/cat_fruit_deglet_citrus_1795613690662.jpg',
      '2026-11-22T15:30:00Z',
    ],
    [
      4, 'sell', 'preserves',
      'Orchard Apricot Preserves & Roasted Pepper Harissa',
      'Louzi Apricot / Baklouti',
      'Wholesale 850g glass jars and 5kg catering tins produced in Mila. Standardized thermal pasteurization, 18-month ambient shelf life.',
      2.90, 'EUR', 'kg', 1200, 14000,
      'Mila, Algeria', 'Oran / Algiers / Export',
      'FOB Skikda or EXW Mila',
      'standard', 'active', '/src/assets/images/cat_preserves_tomato_olives_1795613690997.jpg',
      '2026-11-19T13:10:00Z',
    ],
    [
      5, 'sell', 'other',
      'Raw Mountain Jujube Honey & Cleaned Durum Wheat Lots',
      'Sidr Mountain / Vitron Durum',
      'Traceable high-plateau apiary honey in 25kg food-grade buckets alongside cleaned durum wheat lots (moisture <12.5%) ready for regional mills.',
      1450, 'DZD', 'kg', 200, 4800,
      'Mila, Algeria', 'Algiers / Setif / Export',
      'EXW Mila · Lab Tested',
      'urgent', 'active', '/src/assets/images/cat_other_olive_oil_1795613690343.jpg',
      '2026-11-24T06:45:00Z',
    ],
  ];

  for (const l of listings) {
    insertListing.run(...l);
  }

  const insertQuality = db.prepare(`
    INSERT INTO quality_verifications (
      listing_id, inspector_or_source, harvest_date, grade_spec, packaging_spec,
      storage_temp_c, moisture_or_brix, cert_tags, commodity_specs,
      verification_status, verified_at, notes, audit_log
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const qualityProfiles = [
    [
      1, 'SGS Algeria Agri-Inspection', '2026-11-08', 'Extra Class · Branch Grade A (Caliber 38–42mm)',
      '5kg telescopic corrugated cartons · Euro-pallet wrapped', 'Cold Chain (2°C – 4°C)',
      'Moisture 18.5% · Sugar 68° Brix',
      JSON.stringify(['Phytosanitary Certificate', 'EUR.1 Origin', 'GlobalGAP']),
      JSON.stringify({
        calibration_size: '38–42 mm (24 fruits / 250g)',
        brix_level: '68° Brix',
        moisture_pct: '18.5%',
        storage_temp_range: '2°C – 4°C',
        phyto_cert_ref: 'INPV-BIS-2026-4410',
      }),
      'verified', '2026-11-18T11:20:00Z',
      'Zero live pests; aflatoxin <2 ppb confirmed by Algiers laboratory batch #DZ-8841.',
      JSON.stringify([
        { timestamp: '2026-11-15T09:00:00Z', actor: 'Domaine des Zibans QC', action: 'Lot Registered', notes: 'Moisture & fumigation batch logged.' },
        { timestamp: '2026-11-18T11:20:00Z', actor: 'SGS Algeria Inspector', action: 'Marked Verified', notes: 'Physical sampling & phytosanitary clearance approved.' },
      ]),
    ],
    [
      2, 'INPV Phytosanitary Unit Blida', '2026-11-16', 'Class I Export · Diameter 58–66mm',
      '12kg ventilated wooden/corrugated crates · 80 crates/pallet', 'Cold Chain (4°C – 6°C)',
      'Juice 49% · TSS 11.4° Brix',
      JSON.stringify(['Phytosanitary Certificate', 'MRL Pesticide Test']),
      JSON.stringify({
        calibration_size: '58–66 mm (Caliber 1–3)',
        brix_level: '11.4° Brix',
        moisture_pct: '86.2%',
        storage_temp_range: '4°C – 6°C',
        phyto_cert_ref: 'INPV-BLD-2026-1902',
      }),
      'verified', '2026-11-20T15:05:00Z',
      'Pre-cooled at Mitidja hydro-cooling station; EU MRL compliance verified.',
      JSON.stringify([
        { timestamp: '2026-11-20T15:05:00Z', actor: 'INPV Blida', action: 'Marked Verified', notes: 'Citrus Brix/acid ratio 10.2:1 confirmed.' },
      ]),
    ],
    [
      3, 'Buyer Specification Profile', '2026-11-01 (Min)', 'Commercial Grade I · Caliber 45–70mm',
      '25kg breathable mesh sacks or 1,000kg ventilated big bags', 'Ambient / Cool Shed (8°C – 12°C)',
      'Dry Matter >= 20% · Max Soil 1.5%',
      JSON.stringify(['Origin Declaration', 'Weighbridge Ticket']),
      JSON.stringify({
        calibration_size: '45–70 mm',
        brix_level: 'N/A (Dry Matter 20.5%)',
        moisture_pct: '79.5%',
        storage_temp_range: '8°C – 12°C',
        phyto_cert_ref: 'REQ-SETIF-2026-09',
      }),
      'pending', null,
      'Buyer inspection required on arrival at Setif Cold Hub weighbridge.',
      JSON.stringify([
        { timestamp: '2026-11-24T09:10:00Z', actor: 'Setif Agro-Cold Desk', action: 'Spec Published', notes: 'Awaiting supplier sample validation.' },
      ]),
    ],
    [
      4, 'CACQE Food Safety Lab Constantine', '2026-09-25', 'Industrial Grade A · Hot Break 28–30° Brix',
      '220kg steel aseptic drums · 4 drums/pallet', 'Ambient (< 22°C)',
      '29.4° Brix · pH 4.25',
      JSON.stringify(['ISO 22000', 'HACCP', 'Halal', 'Heavy Metals Lab']),
      JSON.stringify({
        net_weight: '220 kg / drum (Net)',
        packaging_type: 'Aseptic Steel Drum (Food-Grade Liner)',
        shelf_life_expiry: '2028-09-25',
        batch_code: 'ML-TOM-2026-094',
      }),
      'verified', '2026-11-12T10:30:00Z',
      'Sterility incubation test 14 days passed; mold count <20% Howard.',
      JSON.stringify([
        { timestamp: '2026-11-12T10:30:00Z', actor: 'CACQE Lab', action: 'Marked Verified', notes: 'Brix & microbiological report attached.' },
      ]),
    ],
    [
      5, 'IOC Accredited Lab Béjaïa', '2026-11-04', 'Extra Virgin · Free Acidity 0.29%',
      '500ml/750ml dark glass bottles in 12x cartons or 1000L IBC', 'Ambient Controlled (14°C – 18°C)',
      'Acidity 0.29% · Peroxide 6.4 meq O2/kg',
      JSON.stringify(['IOC Organoleptic Panel', 'Organic Cert', 'EUR.1 Origin']),
      JSON.stringify({
        acidity_pct: '0.29% (<= 0.8% Extra Virgin)',
        peroxide_value: '6.4 meq O2/kg',
        press_method: 'Cold Pressed (< 24°C)',
        cultivar: 'Chemlal & Azeradj',
      }),
      'verified', '2026-11-19T14:40:00Z',
      'K232 = 1.82, K270 = 0.14; fruity green profile confirmed by panel.',
      JSON.stringify([
        { timestamp: '2026-11-19T14:40:00Z', actor: 'IOC Lab Béjaïa', action: 'Marked Verified', notes: 'Chemical & sensory panel certified Extra Virgin.' },
      ]),
    ],
    [
      6, 'Buyer Import Spec (Marseille)', '2026-10-15 (Min)', 'Caliber 160/180 · Whole or Pitted in Brine',
      '200L food-grade HDPE export barrels · 80 barrels/20ft FCL', 'Ambient (10°C – 20°C)',
      'Brine NaCl 6.2% · pH 3.8',
      JSON.stringify(['HACCP', 'Phytosanitary Certificate']),
      JSON.stringify({
        net_weight: '130 kg drained / 200L drum',
        packaging_type: '200L HDPE Export Barrel',
        shelf_life_expiry: '2028-10-15',
        batch_code: 'MRS-SIG-2026-FCL',
      }),
      'pending', null,
      'Pre-shipment brine salinity and fermentation stability sample required.',
      JSON.stringify([
        { timestamp: '2026-11-23T10:00:00Z', actor: 'Marseille Négoce QC', action: 'Spec Published', notes: 'Pending supplier pre-shipment sample.' },
      ]),
    ],
    [
      7, 'Coopérative Self-Declaration', '2026-11-14', 'Grade I Cured · Neck-Dry, Firm Skin',
      '20kg plastic returnable crates or 25kg mesh sacks', 'Ambient Ventilated (10°C – 15°C)',
      'Cured Dry Skins · Defect < 2%',
      JSON.stringify(['Origin Declaration']),
      JSON.stringify({
        calibration_size: '50–80 mm',
        brix_level: '9.2° Brix',
        moisture_pct: '84.0%',
        storage_temp_range: '10°C – 15°C',
        phyto_cert_ref: 'SELF-DECL-ADF-2026',
      }),
      'unverified', null,
      'Grower self-declared curing report; third-party inspection available on request.',
      JSON.stringify([
        { timestamp: '2026-11-20T09:00:00Z', actor: 'Setif Agro-Cold', action: 'Self-Declared', notes: 'Field curing completed in Ain Defla.' },
      ]),
    ],
    [
      8, 'Rotterdam Import Compliance Desk', '2026-10-01 (Min)', 'Industrial Pitted Grade B · Clean Cut',
      '10kg poly-lined master cartons · 18 MT per 40ft container', 'Cold Chain (4°C – 8°C)',
      'Moisture 16% – 18% · Max Pit Frag 0.1%',
      JSON.stringify(['SGS Pre-Shipment', 'Aflatoxin Lab', 'EUR.1 Origin']),
      JSON.stringify({
        calibration_size: 'Pitted Whole / Chopped',
        brix_level: '66° Brix',
        moisture_pct: '17.0%',
        storage_temp_range: '4°C – 8°C',
        phyto_cert_ref: 'RTM-IND-2026-71',
      }),
      'pending', null,
      'SGS loading supervision mandatory at Algiers or Skikda port.',
      JSON.stringify([
        { timestamp: '2026-11-22T15:30:00Z', actor: 'Med-Produce B.V.', action: 'Spec Published', notes: 'Awaiting verified Algerian exporter match.' },
      ]),
    ],
    [
      9, 'Mila Internal Quality Lab', '2026-10-28', 'Retail & Foodservice Grade · 65% Fruit Content',
      '12x 850g glass jars/tray or 6x 5kg tins/carton', 'Ambient (< 25°C)',
      '62° Brix · Vacuum Seal Verified',
      JSON.stringify(['ISO 22000', 'Halal']),
      JSON.stringify({
        net_weight: '850g Jar / 5kg Catering Tin',
        packaging_type: 'Glass Jar & Tin',
        shelf_life_expiry: '2028-04-28',
        batch_code: 'ML-209-APR',
      }),
      'verified', '2026-11-14T09:15:00Z',
      'Commercial sterility and seam integrity verified across lot #ML-209.',
      JSON.stringify([
        { timestamp: '2026-11-14T09:15:00Z', actor: 'Mila QC Engineer', action: 'Marked Verified', notes: 'Batch #ML-209 released for trade.' },
      ]),
    ],
    [
      10, 'Mila Apiary & Grain Lab', '2026-11-02', 'Pure Monofloral / Cleaned Vitron Durum',
      '25kg HDPE food buckets (Honey) · 50kg woven PP sacks (Grain)', 'Ambient (15°C – 20°C)',
      'Honey Moisture 16.8% · Durum 12.1%',
      JSON.stringify(['Pollen & Purity Assay', 'Moisture Certificate']),
      JSON.stringify({
        acidity_pct: '0.18% (Honey Free Acid)',
        peroxide_value: 'N/A (HMF 7.2 mg/kg)',
        press_method: 'Cold Centrifuged Unheated',
        cultivar: 'Sidr Mountain / Vitron Durum',
      }),
      'pending', null,
      'Lab pollen profile completed; awaiting export phytosanitary stamp.',
      JSON.stringify([
        { timestamp: '2026-11-24T06:45:00Z', actor: 'Kabylie Terroir QC', action: 'Sample Logged', notes: 'HMF < 8 mg/kg verified.' },
      ]),
    ],
  ];

  for (const q of qualityProfiles) {
    insertQuality.run(...q);
  }

  const insertShipment = db.prepare(`
    INSERT INTO shipments (
      listing_id, buyer_org_id, seller_org_id, tracking_code, transport_mode,
      origin_hub, destination_hub, current_status, eta_at, has_exception, exception_note, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const shipments = [
    [
      1, 6, 1, 'GRM-DZ-2026-841', 'Refrigerated Reefer Truck + Ro-Ro Vessel (4°C)',
      'Biskra Cold Packing Hub, DZ', 'Port of Marseille Terminal 4, FR',
      'Dispatched', '2026-11-27T14:00:00Z', 0, null, '2026-11-24T17:30:00Z',
    ],
    [
      5, 7, 5, 'GRM-DZ-2026-842', '40ft High-Cube Reefer Container (16°C)',
      'Béjaïa Agro-Terminal, DZ', 'Port of Rotterdam Maasvlakte, NL',
      'Customs / Transit Checkpoints', '2026-11-28T09:00:00Z', 1,
      'Port customs physical seal verification delayed 6 hours due to high berth volume; temperature nominal at 15.8°C.',
      '2026-11-25T03:15:00Z',
    ],
    [
      4, 3, 4, 'GRM-DZ-2026-843', 'Standard Curtain-Sider Freight (Ambient)',
      'Mila Processing Plant, DZ', 'Algiers Central Wholesale Hub, DZ',
      'Quality & Packing', '2026-11-26T16:00:00Z', 0, null, '2026-11-24T11:10:00Z',
    ],
    [
      7, 3, 2, 'GRM-DZ-2026-844', 'Refrigerated Box Truck (10°C)',
      'Ain Defla Packing Station, DZ', 'Setif Regional Cold Storage, DZ',
      'Delivered', '2026-11-23T18:00:00Z', 0, null, '2026-11-23T17:42:00Z',
    ],
  ];

  for (const s of shipments) {
    insertShipment.run(...s);
  }

  const insertEvent = db.prepare(`
    INSERT INTO shipment_events (shipment_id, status, location, description, is_exception, occurred_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const events = [
    [1, 'Order Confirmed', 'Biskra, Algeria', 'Commercial contract executed for 12,000 kg Deglet Nour Branch Grade A.', 0, '2026-11-22T09:00:00Z'],
    [1, 'Quality & Packing', 'Biskra Cold Hub', 'SGS phytosanitary inspection passed; 24 pallets pre-cooled to 3.8°C.', 0, '2026-11-23T13:20:00Z'],
    [1, 'Dispatched', 'Port of Algiers Gate 3', 'Reefer trailer sealed (#DZ-90412) and loaded onto Marseille Ro-Ro vessel.', 0, '2026-11-24T17:30:00Z'],

    [2, 'Order Confirmed', 'Béjaïa, Algeria', 'Export allocation confirmed for 6,000L Extra Virgin Olive Oil IBC & glass cartons.', 0, '2026-11-20T10:15:00Z'],
    [2, 'Quality & Packing', 'Béjaïa Agro-Terminal', 'IOC COA & EUR.1 origin documents attached to bill of lading.', 0, '2026-11-21T16:40:00Z'],
    [2, 'Dispatched', 'Port of Béjaïa', 'Container MSKU-482910 departed on Mediterranean feeder vessel.', 0, '2026-11-22T22:00:00Z'],
    [2, 'Customs / Transit Checkpoints', 'Algeciras Transshipment Hub', 'Customs seal inspection queued (+6h berth delay); container telemetry nominal at 15.8°C.', 1, '2026-11-25T03:15:00Z'],

    [3, 'Order Confirmed', 'Mila, Algeria', 'Purchase order confirmed for 18,000 kg Tomato Paste (80 aseptic drums).', 0, '2026-11-23T14:00:00Z'],
    [3, 'Quality & Packing', 'Mila Conserverie Dock B', 'Drums strapped onto heat-treated pallets; CACQE certificate printed.', 0, '2026-11-24T11:10:00Z'],

    [4, 'Order Confirmed', 'Ain Defla, Algeria', 'Regional spot lot confirmed (15,000 kg cured red onions).', 0, '2026-11-21T08:30:00Z'],
    [4, 'Quality & Packing', 'Ain Defla Station', 'Weighbridge verified 15,040 kg net weight across 600 sacks.', 0, '2026-11-22T10:00:00Z'],
    [4, 'Dispatched', 'A1 East-West Highway', 'Truck departed Ain Defla en route to Setif cold hub.', 0, '2026-11-23T06:45:00Z'],
    [4, 'Customs / Transit Checkpoints', 'Bouira Weigh Checkpoint', 'Regional transit inspection cleared with zero damage.', 0, '2026-11-23T11:30:00Z'],
    [4, 'Delivered', 'Setif Regional Cold Storage', 'Signed POD received by Setif warehouse manager; inventory stocked.', 0, '2026-11-23T17:42:00Z'],
  ];

  for (const e of events) {
    insertEvent.run(...e);
  }

  const insertInquiry = db.prepare(`
    INSERT INTO inquiries (listing_id, sender_org_id, offered_price, requested_quantity, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertInquiry.run(
    1, 6, 2.40, 6000,
    'Requesting 6 MT initial trial load for Marseille week 48 arrival. Can issue irrevocable L/C upon SGS certificate.',
    'open', '2026-11-24T12:10:00Z',
  );
  insertInquiry.run(
    5, 7, 6.65, 3000,
    'Interested in 3,000L in 1,000L food-grade IBC totes CIF Rotterdam. Please confirm EUR.1 availability.',
    'open', '2026-11-23T16:45:00Z',
  );
}
