import { ArrowRight, CheckCircle2, ClipboardCheck, ShieldCheck, Truck } from 'lucide-react';
import type { ActiveRoute } from './Header';

interface HowItWorksViewProps {
  onNavigate: (route: ActiveRoute) => void;
  onOpenWizard: () => void;
}

const SELLER_STEPS = [
  {
    num: '01.',
    title: 'Publish Verified Supply Lots',
    body: 'List orchard harvests, cold-storage stock, or processed preserves with exact volume, calibration grade, packaging format, and Incoterms (EXW, FOB, CIF).',
  },
  {
    num: '02.',
    title: 'Attach Crop Quality & Lab Records',
    body: 'Log harvest date, Brix or acidity assays, cold-chain storage temperatures, and phytosanitary or EUR.1 origin certificates for rapid buyer due diligence.',
  },
  {
    num: '03.',
    title: 'Negotiate Quotes & Dispatch Freight',
    body: 'Review commercial inquiries directly from regional wholesalers or Mediterranean importers and track container/reefer milestones through POD delivery.',
  },
];

const BUYER_STEPS = [
  {
    num: '01.',
    title: 'Filter Supply or Post Wanted Tenders',
    body: 'Search active Sell Offers by origin hub (Biskra, Mitidja, Mila, Béjaïa, Setif) or publish a Wanted request specifying required caliber, tonnage, and destination port.',
  },
  {
    num: '02.',
    title: 'Audit Pre-Shipment Compliance',
    body: 'Inspect third-party lab clearances (SGS, CACQE, INPV, IOC) and cold-chain storage conditions before committing irrevocable L/C or contract deposits.',
  },
  {
    num: '03.',
    title: 'Track Corridor Checkpoints Live',
    body: 'Monitor order confirmation, packing inspection, port gate departure, customs clearance, and final warehouse arrival under a unified tracking code.',
  },
];

export function HowItWorksView({ onNavigate, onOpenWizard }: HowItWorksViewProps) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-3xl border-b border-[#E3E7E1] pb-6">
        <p className="text-xs font-medium text-[#14532D]">Dual-Sided Wholesale Trade Protocol</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B] sm:text-3xl">
          How Gram Works for Growers, Processors & Commercial Buyers
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#526058]">
          Gram replaces fragmented WhatsApp trading and unverified broker chains with standardized
          lot specifications, transparent quality audits, and port-to-dock shipment tracking.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold text-[#14221B]">
            For Growers, Cooperatives & Exporters
          </h2>
          <p className="mt-1 text-xs text-[#526058]">
            Turn regional harvests and processed inventory into export-ready contracts.
          </p>

          <div className="mt-6 space-y-6">
            {SELLER_STEPS.map((s) => (
              <div key={s.num} className="border-t border-[#E3E7E1] pt-5 first:border-t-0 first:pt-0">
                <h3 className="font-display text-base font-semibold text-[#14221B]">
                  {s.num} {s.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526058]">{s.body}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenWizard}
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3F22]"
          >
            <span>Post a Sell Offer</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>

        <section className="rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold text-[#14221B]">
            For Wholesalers, Processors & Importers
          </h2>
          <p className="mt-1 text-xs text-[#526058]">
            Secure consistent tonnage with verified phytosanitary and cold-chain compliance.
          </p>

          <div className="mt-6 space-y-6">
            {BUYER_STEPS.map((s) => (
              <div key={s.num} className="border-t border-[#E3E7E1] pt-5 first:border-t-0 first:pt-0">
                <h3 className="font-display text-base font-semibold text-[#14221B]">
                  {s.num} {s.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526058]">{s.body}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('offers')}
            className="mt-8 inline-flex items-center gap-2 rounded-lg border border-[#E3E7E1] bg-white px-5 py-2.5 text-sm font-medium text-[#14221B] hover:bg-[#F8F9F7]"
          >
            <span>Browse Active Market</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Verification & Logistics Pillars */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-[#E3E7E1] bg-white p-6">
          <ShieldCheck className="h-6 w-6 text-[#14532D]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#14221B]">
            Standardized Trade Specs
          </h3>
          <p className="mt-1.5 text-sm text-[#526058]">
            Every lot defines exact calibration, Brix/moisture ranges, unit pricing, and Incoterms
            to prevent contract disputes.
          </p>
        </div>

        <div className="rounded-xl border border-[#E3E7E1] bg-white p-6">
          <ClipboardCheck className="h-6 w-6 text-[#14532D]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#14221B]">
            Quality Audit Trail
          </h3>
          <p className="mt-1.5 text-sm text-[#526058]">
            Inspectors and quality desks update compliance certificates and log verifiable audit
            entries per lot.
          </p>
        </div>

        <div className="rounded-xl border border-[#E3E7E1] bg-white p-6">
          <Truck className="h-6 w-6 text-[#14532D]" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#14221B]">
            End-to-End Corridor Visibility
          </h3>
          <p className="mt-1.5 text-sm text-[#526058]">
            Track overland cold trucks and Mediterranean container shipments across packing, port
            customs, and final arrival.
          </p>
        </div>
      </div>
    </div>
  );
}
