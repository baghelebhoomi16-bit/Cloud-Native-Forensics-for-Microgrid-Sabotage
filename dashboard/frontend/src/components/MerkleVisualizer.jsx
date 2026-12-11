import React, { useState, useEffect } from 'react';
import { GitCommit, Layers, ShieldCheck, ArrowUpRight, ChevronDown } from 'lucide-react';

export default function MerkleVisualizer({ bundle }) {
  const [selectedLeafIdx, setSelectedLeafIdx] = useState(
    bundle?.flagged_indices?.[0] ?? 0
  );
  const [showProofDrawer, setShowProofDrawer] = useState(false);
  const [showLeafGrid, setShowLeafGrid] = useState(false);

  useEffect(() => {
    if (bundle) {
      setSelectedLeafIdx(bundle?.flagged_indices?.[0] ?? 0);
    }
  }, [bundle?.bundle_id]);

  if (!bundle) {
    return (
      <section className="editorial-card" style={{ padding: '3.5rem 1.75rem', textAlign: 'center' }}>
        <Layers size={28} color="var(--charcoal-400)" style={{ margin: '0 auto 0.85rem' }} />
        <h3 className="font-display" style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>
          Select an Evidence Bundle
        </h3>
        <p style={{ fontSize: '0.875rem', color: 'var(--charcoal-500)' }}>
          Choose a sealed bundle from the catalog to inspect its chain of custody and Merkle inclusion proofs.
        </p>
      </section>
    );
  }

  const leaves = bundle.leaf_hashes || [];
  const root = bundle.merkle_root || '';
  const proofs = bundle.inclusion_proofs || {};
  const currentProof = proofs[String(selectedLeafIdx)] || [];
  const flaggedCount = (bundle.flagged_indices || []).length;

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.85rem)' }}>
      <div className="section-header">
        <div>
          <span className="section-kicker">Chain of Custody</span>
          <h2 className="font-display" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <GitCommit size={18} color="var(--forest)" aria-hidden="true" />
            <span>Merkle Custody Summary</span>
          </h2>
        </div>

        <span className="status-pill status-nominal font-mono tabular-nums">
          {bundle.leaf_count} Leaves Sealed
        </span>
      </div>

      {/* Primary Forensic Summary Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem',
          marginBottom: '1.35rem',
        }}
      >
        <div style={{ padding: '0.95rem 1.1rem', backgroundColor: 'var(--paper-base)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-sm)' }}>
          <span className="section-kicker">Target Node</span>
          <span className="font-display" style={{ fontSize: '1.2rem', color: 'var(--charcoal-950)' }}>
            {bundle.target_node || (bundle.bundle_id?.match(/node_\d+/i)?.[0] ?? 'Microgrid')}
          </span>
        </div>

        <div style={{ padding: '0.95rem 1.1rem', backgroundColor: 'var(--paper-base)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-sm)' }}>
          <span className="section-kicker">Flagged Frames</span>
          <span className="font-display tabular-nums" style={{ fontSize: '1.2rem', color: flaggedCount > 0 ? 'var(--crimson)' : 'var(--forest)' }}>
            {flaggedCount} {flaggedCount === 1 ? 'Frame' : 'Frames'}
          </span>
        </div>

        <div style={{ padding: '0.95rem 1.1rem', backgroundColor: 'var(--paper-base)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-sm)' }}>
          <span className="section-kicker">Proof Depth</span>
          <span className="font-display tabular-nums" style={{ fontSize: '1.2rem', color: 'var(--charcoal-950)' }}>
            {currentProof.length} Hashes
          </span>
        </div>
      </div>

      {/* Merkle Root Anchor */}
      <div className="charcoal-panel" style={{ padding: '1.15rem 1.3rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#4ADE80' }}>
            <ShieldCheck size={15} aria-hidden="true" />
            Merkle Root Anchor (SHA-256)
          </span>
          <span className="font-mono" style={{ fontSize: '0.7rem', color: '#A3ACA6' }}>
            Immutable Digest
          </span>
        </div>
        <p className="font-mono" style={{ fontSize: '0.78rem', color: '#F6F5F1', wordBreak: 'break-all', userSelect: 'all', fontWeight: 600 }}>
          {root}
        </p>
      </div>

      {/* Collapsible Inclusion Proof Drawer */}
      <div className="disclosure-box" style={{ marginTop: 0, paddingTop: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <ArrowUpRight size={15} color="var(--crimson)" aria-hidden="true" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--charcoal-950)' }}>
              Audit Path for Leaf #{selectedLeafIdx}
            </span>
            {bundle.flagged_indices?.includes(selectedLeafIdx) && (
              <span className="status-pill status-attack">Flagged</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowProofDrawer((prev) => !prev)}
            className="btn btn-sm btn-charcoal"
            aria-expanded={showProofDrawer}
          >
            <span>{showProofDrawer ? 'Hide Sibling Hashes' : 'Inspect Inclusion Proof'}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showProofDrawer ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform var(--transition-fast)',
              }}
            />
          </button>
        </div>

        {showProofDrawer && (
          <div className="disclosure-content">
            {currentProof.length > 0 ? (
              <div className="font-mono" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.74rem' }}>
                {currentProof.map((step, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '0.55rem',
                      padding: '0.55rem 0.75rem',
                      backgroundColor: 'var(--paper-card)',
                      border: '1px solid var(--rule-hairline)',
                      borderRadius: 'var(--radius-xs)',
                    }}
                  >
                    <span style={{ color: 'var(--charcoal-500)', fontSize: '0.7rem', fontWeight: 600 }}>
                      Level {idx + 1} ({step.direction}):
                    </span>
                    <span style={{ color: 'var(--charcoal-950)', wordBreak: 'break-all' }}>{step.sibling}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--charcoal-500)', fontStyle: 'italic' }}>
                No sibling hashes recorded for this leaf.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Collapsible Raw Leaf Records */}
      <div className="disclosure-box">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--charcoal-950)' }}>
            Raw Leaf Records ({leaves.length})
          </span>
          <button
            type="button"
            onClick={() => setShowLeafGrid((prev) => !prev)}
            className="btn btn-sm btn-forest"
            aria-expanded={showLeafGrid}
          >
            <span>{showLeafGrid ? 'Hide Leaf Hashes' : 'Browse Leaf Hashes'}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showLeafGrid ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform var(--transition-fast)',
              }}
            />
          </button>
        </div>

        {showLeafGrid && (
          <div className="disclosure-content">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: '0.6rem',
                maxHeight: '240px',
                overflowY: 'auto',
                paddingRight: '0.2rem',
              }}
            >
              {leaves.map((leaf, idx) => {
                const isFlagged = bundle.flagged_indices?.includes(idx);
                const isSelected = selectedLeafIdx === idx;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedLeafIdx(idx);
                      setShowProofDrawer(true);
                    }}
                    className={`btn btn-sm ${isFlagged ? 'btn-crimson' : isSelected ? 'btn-forest' : 'btn-charcoal'} ${isSelected ? 'is-active' : ''}`}
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '0.6rem 0.75rem',
                      height: 'auto',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <span className="font-mono tabular-nums" style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                        Leaf #{idx}
                      </span>
                      {isFlagged && (
                        <span className="font-mono" style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase' }}>
                          Flagged
                        </span>
                      )}
                    </div>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '0.675rem',
                        width: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        opacity: 0.85,
                      }}
                    >
                      {leaf}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
