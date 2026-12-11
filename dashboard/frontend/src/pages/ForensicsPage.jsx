import React from 'react';
import EvidenceBundleViewer from '../components/EvidenceBundleViewer';
import MerkleVisualizer from '../components/MerkleVisualizer';

export default function ForensicsPage({
  bundles,
  selectedBundle,
  onSelectBundle,
  onRefreshBundles,
}) {
  return (
    <div className="page-stack">
      <div
        className="animate-enter"
        style={{
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--rule-hairline)',
        }}
      >
        <span className="section-kicker">Tamper-Evident Custody</span>
        <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)' }}>
          Evidence Vault &amp; Merkle Verifier
        </h1>
      </div>

      <div className="grid-split-forensics animate-enter-delay-1">
        <EvidenceBundleViewer
          bundles={bundles}
          selectedBundleId={selectedBundle?.bundle_id}
          onSelectBundle={onSelectBundle}
          onRefresh={onRefreshBundles}
        />
        <MerkleVisualizer bundle={selectedBundle} />
      </div>
    </div>
  );
}
