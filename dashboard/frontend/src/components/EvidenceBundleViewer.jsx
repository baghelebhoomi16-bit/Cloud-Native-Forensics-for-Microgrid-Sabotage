import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Download,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  ChevronDown,
} from 'lucide-react';

function extractNodeLabel(bundleId) {
  if (!bundleId) return 'Unknown Bus';
  const match = bundleId.match(/node_\d+/i);
  return match ? match[0] : 'Microgrid';
}

export default function EvidenceBundleViewer({
  bundles,
  onSelectBundle,
  selectedBundleId,
  onRefresh,
}) {
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifiedBundleId, setVerifiedBundleId] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCryptoDetails, setShowCryptoDetails] = useState(false);

  const filteredBundles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (bundles || []).filter((b) => {
      if (!q) return true;
      return (
        b.bundle_id?.toLowerCase().includes(q) ||
        b.merkle_root?.toLowerCase().includes(q)
      );
    });
  }, [bundles, searchQuery]);

  const handleVerify = async (bundleId) => {
    setIsVerifying(true);
    setVerificationResult(null);
    setVerifiedBundleId(bundleId);
    setShowCryptoDetails(false);
    try {
      const res = await fetch('/api/v1/dashboard/evidence/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundle_id: bundleId }),
      });
      const data = await res.json();
      setVerificationResult(data);
    } catch (err) {
      setVerificationResult({
        is_valid: false,
        details: [`Network/verification error: ${err.message}`],
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDownload = async (bundleId) => {
    try {
      const res = await fetch(`/api/v1/dashboard/evidence/bundles/${bundleId}`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bundleId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Download failed: ${err.message}`);
    }
  };

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.85rem)' }}>
      <div className="section-header">
        <div>
          <span className="section-kicker">WORM Vault Catalog</span>
          <h2 className="font-display" style={{ fontSize: '1.35rem' }}>
            Sealed Evidence Bundles
          </h2>
        </div>

        <button type="button" onClick={onRefresh} className="btn btn-sm btn-charcoal">
          <RefreshCw size={14} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
        <Search
          size={14}
          color="var(--charcoal-500)"
          style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search bundle ID or node..."
          aria-label="Search evidence bundles"
          className="editorial-input"
          style={{ paddingLeft: '2.2rem', minHeight: '38px' }}
        />
      </div>

      {/* Bundle Catalog List */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
          maxHeight: '380px',
          overflowY: 'auto',
          marginBottom: '1.5rem',
          paddingRight: '0.25rem',
        }}
      >
        {filteredBundles.length === 0 ? (
          <div
            style={{
              padding: '2.25rem 1rem',
              textAlign: 'center',
              backgroundColor: 'var(--paper-base)',
              border: '1px solid var(--rule-hairline)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--charcoal-500)',
              fontSize: '0.875rem',
            }}
          >
            {bundles?.length === 0
              ? 'No sealed evidence bundles in vault yet.'
              : 'No bundles match your search.'}
          </div>
        ) : (
          filteredBundles.map((bundle) => {
            const isSelected = selectedBundleId === bundle.bundle_id;
            const isVerifiedThis = verifiedBundleId === bundle.bundle_id && verificationResult;
            const nodeLabel = extractNodeLabel(bundle.bundle_id);

            return (
              <div
                key={bundle.bundle_id}
                onClick={() => onSelectBundle(bundle.bundle_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBundle(bundle.bundle_id);
                  }
                }}
                style={{
                  padding: '1.15rem 1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${isSelected ? 'var(--forest)' : 'var(--rule-hairline)'}`,
                  backgroundColor: isSelected ? 'var(--forest-tint)' : 'var(--paper-base)',
                  cursor: 'pointer',
                  transition: 'border-color var(--transition-fast)',
                }}
              >
                {/* Primary Row: Node + Status Badge + Timestamp */}
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.55rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className="font-display" style={{ fontSize: '1.05rem', color: 'var(--charcoal-950)' }}>
                      {nodeLabel}
                    </span>
                    {isVerifiedThis ? (
                      <span className={`status-pill ${verificationResult.is_valid ? 'status-nominal' : 'status-critical'}`}>
                        {verificationResult.is_valid ? 'Chain Intact' : 'Tampered'}
                      </span>
                    ) : (
                      <span className="status-pill status-charcoal">Sealed</span>
                    )}
                  </div>

                  <span className="font-mono tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
                    {new Date(bundle.created_at * 1000).toLocaleString()}
                  </span>
                </div>

                {/* Secondary Metadata Line */}
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--charcoal-700)', marginBottom: '0.85rem' }}>
                  <span className="font-mono" style={{ color: 'var(--charcoal-500)', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {bundle.bundle_id}
                  </span>
                  <span className="font-mono tabular-nums">
                    <strong>{bundle.leaf_count}</strong> frames sealed
                  </span>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => handleVerify(bundle.bundle_id)}
                    disabled={isVerifying}
                    className="btn btn-sm btn-forest"
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>{isVerifying && verifiedBundleId === bundle.bundle_id ? 'Verifying…' : 'Verify Integrity'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(bundle.bundle_id)}
                    className="btn btn-sm btn-charcoal"
                  >
                    <Download size={13} aria-hidden="true" />
                    <span>Download JSON</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Verification Summary Card with Collapsible Technical Breakdown */}
      {verificationResult && (
        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-sm)',
            border: `1px solid ${verificationResult.is_valid ? 'var(--forest)' : 'var(--crimson)'}`,
            backgroundColor: verificationResult.is_valid ? 'var(--forest-tint)' : 'var(--crimson-tint)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              {verificationResult.is_valid ? (
                <CheckCircle2 size={20} color="var(--forest-deep)" />
              ) : (
                <XCircle size={20} color="var(--crimson-deep)" />
              )}
              <div>
                <p style={{ fontWeight: 700, fontSize: '0.925rem', color: verificationResult.is_valid ? 'var(--forest-deep)' : 'var(--crimson-deep)' }}>
                  {verificationResult.is_valid ? 'Cryptographic Integrity Verified' : 'Tamper Detected / Verification Failed'}
                </p>
                <p className="font-mono tabular-nums" style={{ fontSize: '0.74rem', color: 'var(--charcoal-700)' }}>
                  {verificationResult.leaf_count} telemetry records audited
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCryptoDetails((prev) => !prev)}
              className={`btn btn-sm ${verificationResult.is_valid ? 'btn-forest' : 'btn-crimson'}`}
              aria-expanded={showCryptoDetails}
            >
              <span>{showCryptoDetails ? 'Hide Proof Details' : 'View Proof Details'}</span>
              <ChevronDown
                size={14}
                style={{
                  transform: showCryptoDetails ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform var(--transition-fast)',
                }}
              />
            </button>
          </div>

          {showCryptoDetails && (
            <div className="disclosure-box">
              <div className="font-mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.6rem', fontSize: '0.74rem', marginBottom: '0.85rem' }}>
                {[
                  { label: 'Header Seal', ok: verificationResult.seal_valid, yes: 'VALID', no: 'TAMPERED' },
                  { label: 'Record Bit-Level', ok: verificationResult.records_intact, yes: 'INTACT', no: 'TAMPERED' },
                  { label: 'Merkle Root', ok: verificationResult.root_matches, yes: 'MATCH', no: 'MISMATCH' },
                  { label: 'Inclusion Proofs', ok: verificationResult.proofs_valid, yes: 'VALID', no: 'FAILED' },
                ].map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.55rem 0.75rem',
                      backgroundColor: 'var(--paper-card)',
                      border: '1px solid var(--rule-hairline)',
                      borderRadius: 'var(--radius-xs)',
                    }}
                  >
                    <span style={{ color: 'var(--charcoal-500)' }}>{item.label}:</span>
                    <strong style={{ color: item.ok ? 'var(--forest)' : 'var(--crimson)' }}>
                      {item.ok ? item.yes : item.no}
                    </strong>
                  </div>
                ))}
              </div>

              {verificationResult.recomputed_root && (
                <div className="font-mono" style={{ padding: '0.75rem', backgroundColor: 'var(--paper-card)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-xs)', fontSize: '0.72rem' }}>
                  <span style={{ color: 'var(--charcoal-500)', display: 'block', marginBottom: '0.2rem' }}>Recomputed SHA-256 Root:</span>
                  <span style={{ wordBreak: 'break-all', color: 'var(--charcoal-950)', fontWeight: 600 }}>
                    {verificationResult.recomputed_root}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
