import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Clock, ExternalLink, Printer, X } from 'lucide-react';
import type { LanguageCode, Listing, QualityVerification } from '../types';
import { TRANSLATIONS } from '../lib/i18n';

interface QualityPassportModalProps {
  listing: Listing;
  quality: QualityVerification;
  language: LanguageCode;
  appBaseUrl?: string;
  onClose: () => void;
  onOpenPublicVerify: (lotId: number) => void;
}

export function QualityPassportModal({
  listing,
  quality,
  language,
  appBaseUrl,
  onClose,
  onOpenPublicVerify,
}: QualityPassportModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const t = TRANSLATIONS[language];

  const base =
    appBaseUrl && appBaseUrl.startsWith('http')
      ? appBaseUrl.replace(/\/$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : 'http://localhost:3000';
  const verifyUrl = `${base}/verify/${listing.id}`;

  useEffect(() => {
    QRCode.toDataURL(verifyUrl, {
      width: 148,
      margin: 1,
      color: { dark: '#14221B', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [verifyUrl]);

  const specs = quality.commodity_specs ?? {};

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="print-passport-sheet max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-10">
        {/* Non-print Action Bar */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E7E1] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F3F22]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.passport.printBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPublicVerify(listing.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E7E1] bg-white px-3.5 py-2 text-xs font-medium text-[#14221B] hover:bg-[#F8F9F7]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.passport.publicVerifyLink}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quality passport"
            className="rounded-lg border border-[#E3E7E1] p-2 text-[#526058] hover:bg-[#F8F9F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable Official Passport Document */}
        <div className="border border-[#14221B]/15 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E3E7E1] pb-6 sm:flex-row sm:items-start">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold text-[#14532D]">Gram</span>
                <span className="text-xs text-[#526058]">· Lot #{listing.id}</span>
              </div>
              <h2
                id="passport-title"
                className="mt-2 font-display text-2xl font-bold text-[#14221B]"
              >
                {t.passport.title}
              </h2>
              <p className="mt-1 text-xs text-[#526058]">{t.passport.subtitle}</p>

              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
                {quality.verification_status === 'verified' ? (
                  <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Status: {t.verification.verified}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Status: {t.verification[quality.verification_status]}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center border border-[#E3E7E1] bg-[#F8F9F7] p-3 text-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Verification Code for Lot #${listing.id}`}
                  className="h-28 w-28"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center text-xs text-[#526058]">
                  QR Loading
                </div>
              )}
              <span className="mt-1.5 font-mono text-[10px] text-[#526058]">
                /verify/{listing.id}
              </span>
            </div>
          </div>

          {/* Lot & Producer Summary */}
          <dl className="mt-6 grid grid-cols-1 gap-4 border-b border-[#E3E7E1] pb-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#526058]">Commodity Lot</dt>
              <dd className="mt-0.5 font-semibold text-[#14221B]">{listing.title}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#526058]">Cultivar / Variety</dt>
              <dd className="mt-0.5 font-medium text-[#14221B]">{listing.variety}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#526058]">Producer / Exporter</dt>
              <dd className="mt-0.5 font-medium text-[#14221B]">
                {listing.organization?.name} ({listing.organization?.region_country})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#526058]">Origin & Trade Corridor</dt>
              <dd className="mt-0.5 font-medium text-[#14221B]">
                {listing.origin_location} → {listing.destination_location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#526058]">Harvest / Production Date</dt>
              <dd className="mt-0.5 font-mono text-[#14221B] tabular-nums">
                {quality.harvest_date || 'Not Specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#526058]">Packaging & Storage Regime</dt>
              <dd className="mt-0.5 text-[#14221B]">
                {quality.packaging_spec} · {quality.storage_temp_c}
              </dd>
            </div>
          </dl>

          {/* Commodity-Specific Technical Parameters */}
          <div className="mt-6 border-b border-[#E3E7E1] pb-6">
            <h3 className="font-display text-sm font-semibold text-[#14221B]">
              Technical & Laboratory Parameters ({t.categories[listing.category]})
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[#526058]">Grade Spec</dt>
                <dd className="mt-0.5 font-medium text-[#14221B]">{quality.grade_spec}</dd>
              </div>
              <div>
                <dt className="text-[#526058]">General Assay</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                  {quality.moisture_or_brix}
                </dd>
              </div>
              {specs.acidity_pct && (
                <div>
                  <dt className="text-[#526058]">Free Acidity %</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.acidity_pct}
                  </dd>
                </div>
              )}
              {specs.peroxide_value && (
                <div>
                  <dt className="text-[#526058]">Peroxide Value</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.peroxide_value}
                  </dd>
                </div>
              )}
              {specs.press_method && (
                <div>
                  <dt className="text-[#526058]">Extraction / Press Method</dt>
                  <dd className="mt-0.5 font-medium text-[#14221B]">{specs.press_method}</dd>
                </div>
              )}
              {specs.cultivar && (
                <div>
                  <dt className="text-[#526058]">Cultivar</dt>
                  <dd className="mt-0.5 font-medium text-[#14221B]">{specs.cultivar}</dd>
                </div>
              )}
              {specs.calibration_size && (
                <div>
                  <dt className="text-[#526058]">Calibration / Size</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.calibration_size}
                  </dd>
                </div>
              )}
              {specs.brix_level && (
                <div>
                  <dt className="text-[#526058]">Brix Sugar Level</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">{specs.brix_level}</dd>
                </div>
              )}
              {specs.moisture_pct && (
                <div>
                  <dt className="text-[#526058]">Moisture %</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.moisture_pct}
                  </dd>
                </div>
              )}
              {specs.phyto_cert_ref && (
                <div>
                  <dt className="text-[#526058]">Phytosanitary Ref.</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.phyto_cert_ref}
                  </dd>
                </div>
              )}
              {specs.net_weight && (
                <div>
                  <dt className="text-[#526058]">Net Weight</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">{specs.net_weight}</dd>
                </div>
              )}
              {specs.packaging_type && (
                <div>
                  <dt className="text-[#526058]">Packaging Container</dt>
                  <dd className="mt-0.5 font-medium text-[#14221B]">{specs.packaging_type}</dd>
                </div>
              )}
              {specs.shelf_life_expiry && (
                <div>
                  <dt className="text-[#526058]">Shelf Life / Expiry</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">
                    {specs.shelf_life_expiry}
                  </dd>
                </div>
              )}
              {specs.batch_code && (
                <div>
                  <dt className="text-[#526058]">Production Batch Code</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#14221B]">{specs.batch_code}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Inspector Sign-Off & Certificates */}
          <div className="mt-6 flex flex-col justify-between gap-4 text-xs sm:flex-row sm:items-end">
            <div>
              <div className="text-[#526058]">Certifications & Compliance Docs</div>
              <div className="mt-1 font-medium text-[#14221B]">
                {quality.cert_tags.length > 0
                  ? quality.cert_tags.join(' · ')
                  : 'Standard Origin Declaration'}
              </div>
              {quality.notes && <p className="mt-2 text-[#526058]">Audit Note: {quality.notes}</p>}
            </div>

            <div className="sm:text-right">
              <div className="text-[#526058]">Inspector / Verification Source</div>
              <div className="mt-0.5 font-semibold text-[#14221B]">
                {quality.inspector_or_source}
              </div>
              <div className="mt-0.5 font-mono text-[#526058] tabular-nums">
                {quality.verified_at
                  ? `Signed: ${new Date(quality.verified_at).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}`
                  : 'Awaiting Inspector Sign-Off'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
