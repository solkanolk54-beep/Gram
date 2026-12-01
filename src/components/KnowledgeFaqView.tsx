import { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';

const KNOWLEDGE_GUIDES = [
  {
    category: 'Post-Harvest & Cold Chain',
    title: 'Deglet Nour Dates: Moisture Targets & Reefer Export Protocol',
    readTime: '4 min guide',
    summary:
      'Optimal export moisture for Branch Grade A Deglet Nour ranges between 18% and 21%. Maintain forced-air pre-cooling down to 2°C–4°C prior to fumigation and telescopic 5kg carton palletization to preserve translucent amber skin quality across Mediterranean Ro-Ro crossings.',
  },
  {
    category: 'Export Compliance',
    title: 'EUR.1 Movement Certificate & EU Phytosanitary Clearance',
    readTime: '5 min guide',
    summary:
      'Algerian agri-food exporters shipping citrus, dates, or olive oil to Marseille, Valencia, or Rotterdam require an INPV phytosanitary certificate matched with an EUR.1 preference certificate for reduced EU import tariffs under the Association Agreement.',
  },
  {
    category: 'Processing & Preserves',
    title: 'Industrial Tomato Paste (28–30° Brix) Aseptic Drum Standards',
    readTime: '3 min guide',
    summary:
      'Double-concentrated hot-break tomato paste packed in 220kg steel drums must verify Howard mold count below 20%, pH between 4.15 and 4.35, and Color a/b ratio >= 2.10 via accredited laboratory COA prior to CIF dispatch.',
  },
  {
    category: 'Olive Oil Trade',
    title: 'Extra Virgin Olive Oil: Acidity, Peroxide & K232/K270 Assays',
    readTime: '4 min guide',
    summary:
      'To qualify as Extra Virgin under International Olive Council (IOC) norms, free fatty acidity must remain <= 0.8% (premium Kabyle lots typically achieve 0.25%–0.40%), peroxide value <= 20 meq O2/kg, and transport must remain dark and temperature-buffered (14°C–18°C).',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Who can publish Sell Offers and Wanted Requests on Gram?',
    a: 'Verified agricultural growers, cooperatives, cold-storage operators, food processors, regional wholesalers, and international commercial importers can publish both supply offers and procurement requests.',
  },
  {
    q: 'How does the Crop Quality Verification status work?',
    a: 'Each lot begins as Self-Declared or Pending Inspection. Once an accredited laboratory or inspection body (such as SGS, INPV, CACQE, or IOC labs) uploads harvest date, calibration, storage temperature, and certificate checks, the status updates to Verified with an immutable audit log.',
  },
  {
    q: 'Which currencies and Incoterms are supported for cross-border trade?',
    a: 'Listings support DZD for domestic Algerian wholesale hubs (Setif, Algiers, Oran, Ain Defla) as well as USD and EUR for export corridors (FOB Algiers/Béjaïa/Skikda, CIF Marseille/Rotterdam/Valencia, and DAP).',
  },
  {
    q: 'How do I track an active shipment or log a customs checkpoint?',
    a: 'Open the Shipment Tracker tab and enter a tracking code such as GRM-DZ-2026-841 or select an active corridor shipment. Logistics operators can append new milestones across Order Confirmed, Quality & Packing, Dispatched, Customs / Transit Checkpoints, and Delivered.',
  },
  {
    q: 'What happens when a buyer submits a Trade Inquiry?',
    a: 'Submitting an inquiry records the buyer’s offered unit price, requested volume (validated against the lot’s minimum order quantity), and commercial delivery terms directly on the listing record for counterparty negotiation.',
  },
  {
    q: 'How are Urgent, Premium, and Featured tags used?',
    a: 'Urgent highlights time-sensitive perishable harvests or immediate procurement tenders. Premium identifies export-certified high-grade lots (e.g. <0.35% acidity olive oil or Grade A dates). Featured highlights high-volume industrial or multi-container contracts.',
  },
];

export function KnowledgeFaqView() {
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    if (!faqQuery.trim()) return true;
    const q = faqQuery.toLowerCase();
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-3xl border-b border-[#E3E7E1] pb-6">
        <p className="text-xs font-medium text-[#14532D]">Agronomy, Post-Harvest & Export Corridors</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
          Knowledge Base & Trade FAQ
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#526058]">
          Practical technical guidance on post-harvest cold-chain handling, Mediterranean export
          documentation, and marketplace workflows.
        </p>
      </div>

      {/* Knowledge Guides Grid */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-[#14221B]">
          Regional Agronomy & Trade Guides
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {KNOWLEDGE_GUIDES.map((guide) => (
            <article
              key={guide.title}
              className="rounded-xl border border-[#E3E7E1] bg-white p-6"
            >
              <div className="flex items-center gap-2 text-xs text-[#526058]">
                <span className="font-medium text-[#14532D]">{guide.category}</span>
                <span aria-hidden="true">·</span>
                <span>{guide.readTime}</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-[#14221B]">
                {guide.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#526058]">{guide.summary}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Searchable FAQ */}
      <section id="faq" className="mt-14 rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E3E7E1] pb-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14221B]">
              Frequently Asked Questions
            </h2>
            <p className="mt-1 text-xs text-[#526058]">
              Search marketplace verification, logistics, and Incoterms policies.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <label htmlFor="faq-search" className="sr-only">
              Search FAQ
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526058]"
              aria-hidden="true"
            />
            <input
              id="faq-search"
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search FAQ..."
              className="w-full rounded-lg border border-[#E3E7E1] bg-[#F8F9F7] py-2 pl-9 pr-3 text-sm text-[#14221B] focus:border-[#14532D] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#E3E7E1]">
          {filteredFaqs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#526058]">
              No FAQ entries match "{faqQuery}".
            </p>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-display text-sm font-semibold text-[#14221B] hover:text-[#14532D]"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#526058]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#526058]" aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pr-8 text-sm leading-relaxed text-[#526058]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
