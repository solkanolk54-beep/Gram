import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import { fetchVerifyLot } from '../api/client';
import type { Category, Organization, QualityVerification } from '../types';
import { CATEGORY_LABELS } from '../lib/marketplace';

interface PublicVerifyViewProps {
  lotId: number;
  onBackToMarketplace: () => void;
}

export function PublicVerifyView({ lotId, onBackToMarketplace }: PublicVerifyViewProps) {
  const [data, setData] = useState<{
    lot_id: number;
    title: string;
    variety: string;
    category: Category;
    origin_location: string;
    destination_location: string;
    commercial_terms: string;
    organization: Organization;
    quality_verification: QualityVerification;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchVerifyLot(lotId)
      .then((res) => setData(res))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to verify lot passport'),
      )
      .finally(() => setLoading(false));
  }, [lotId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-2xl border border-[#E3E7E1] bg-white" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <button
          type="button"
          onClick={onBackToMarketplace}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#14532D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Gram Marketplace</span>
        </button>
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-6 text-sm text-[#991B1B]">
          {error || 'Verification passport not found.'}
        </div>
      </div>
    );
  }

  const qv = data.quality_verification;
  const specs = qv.commodity_specs ?? {};

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={onBackToMarketplace}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#526058] hover:text-[#14221B]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Open Full Marketplace</span>
      </button>

      <div className="mt-6 rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3E7E1] pb-5">
          <div>
            <p className="font-mono text-xs text-[#14532D]">
              Public Lot Verification · /verify/{data.lot_id}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#14221B]">
              {data.title}
            </h1>
            <p className="mt-1 text-xs text-[#526058]">
              {CATEGORY_LABELS[data.category]} · {data.variety} · {data.origin_location}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
              qv.verification_status === 'verified'
                ? 'text-[#15803D]'
                : qv.verification_status === 'pending'
                  ? 'text-[#B45309]'
                  : 'text-[#526058]'
            }`}
          >
            {qv.verification_status === 'verified' ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Clock className="h-5 w-5" aria-hidden="true" />
            )}
            <span>
              {qv.verification_status === 'verified'
                ? 'Verified Passport'
                : qv.verification_status === 'pending'
                  ? 'Pending Inspection'
                  : 'Self-Declared'}
            </span>
          </span>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-b border-[#E3E7E1] pb-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#526058]">Exporter / Producer</dt>
            <dd className="mt-1 flex items-center gap-1.5 font-medium text-[#14221B]">
              <ShieldCheck className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>{data.organization.name}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#526058]">Inspector / Lab Authority</dt>
            <dd className="mt-1 font-medium text-[#14221B]">{qv.inspector_or_source}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#526058]">Harvest / Production Date</dt>
            <dd className="mt-1 font-mono text-[#14221B] tabular-nums">
              {qv.harvest_date || 'N/A'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#526058]">Storage & Packaging</dt>
            <dd className="mt-1 text-[#14221B]">
              {qv.storage_temp_c} · {qv.packaging_spec}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#526058]">Assay / Moisture / Brix</dt>
            <dd className="mt-1 font-mono text-[#14221B]">{qv.moisture_or_brix}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#526058]">Compliance Certificates</dt>
            <dd className="mt-1 text-[#14221B]">
              {qv.cert_tags.length > 0 ? qv.cert_tags.join(' · ') : 'Origin Declaration'}
            </dd>
          </div>
        </dl>

        {Object.keys(specs).length > 0 && (
          <div className="mt-6 border-b border-[#E3E7E1] pb-6">
            <h2 className="font-display text-sm font-semibold text-[#14221B]">
              Commodity-Specific Technical Parameters
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              {Object.entries(specs)
                .filter(([, val]) => Boolean(val))
                .map(([key, val]) => (
                  <div key={key}>
                    <dt className="text-[#526058]">{key.replace(/_/g, ' ')}</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#14221B]">{val}</dd>
                  </div>
                ))}
            </dl>
          </div>
        )}

        <div className="mt-6">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-[#14221B]">
              Verification Audit Log
            </h2>
          </div>
          <ul className="mt-3 divide-y divide-[#E3E7E1]">
            {qv.audit_log.map((entry, idx) => (
              <li key={idx} className="py-3 text-xs">
                <div className="flex items-center justify-between gap-2 font-medium text-[#14221B]">
                  <span>
                    {entry.action} · {entry.actor}
                  </span>
                  <span className="font-mono text-[#526058] tabular-nums">
                    {new Date(entry.timestamp).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-[#526058]">{entry.notes}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
