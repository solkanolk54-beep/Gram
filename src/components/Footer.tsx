import type { ActiveRoute } from './Header';

interface FooterProps {
  onNavigate: (route: ActiveRoute) => void;
  onSelectCategory: (cat: 'fruit' | 'vegetables' | 'preserves' | 'other') => void;
}

export function Footer({ onNavigate, onSelectCategory }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-[#E3E7E1] bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <span className="font-display text-lg font-bold tracking-tight text-[#14221B]">
              Gram
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-[#526058]">
              B2B wholesale and export agri-food marketplace connecting Algerian agricultural hubs
              with Mediterranean and international commercial buyers.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#14221B]">Commodities</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#526058]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('fruit')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Fruit & Dates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('vegetables')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Fresh Vegetables
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('preserves')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Preserves & Pastes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('other')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Olive Oil, Honey & Grains
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#14221B]">Trade Infrastructure</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#526058]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('quality')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Quality Verification
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shipments')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Shipment Tracker
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('knowledge')}
                  className="hover:text-[#14532D] transition-colors"
                >
                  Knowledge & FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#14221B]">Key Corridors</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#526058]">
              Biskra · Mitidja · Setif · Mila · Béjaïa · Ain Defla · Algiers Port · Marseille ·
              Rotterdam
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E3E7E1] pt-6 text-xs text-[#526058] sm:flex-row sm:items-center">
          <span>© 2026 Gram Agricultural & Agri-Food Trade Exchange. All rights reserved.</span>
          <span>Incoterms 2020 · Phytosanitary & Cold-Chain Compliant</span>
        </div>
      </div>
    </footer>
  );
}
