import React, { useState } from 'react';
import EvidenceBundleViewer from '../components/EvidenceBundleViewer';
import MerkleVisualizer from '../components/MerkleVisualizer';

export default function ForensicsPage({ bundles, selectedBundle, onSelectBundle, onRefreshBundles }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Bundle Catalog & Verification Trigger */}
        <div className="lg:col-span-5">
          <EvidenceBundleViewer
            bundles={bundles}
            selectedBundleId={selectedBundle?.bundle_id}
            onSelectBundle={onSelectBundle}
            onRefresh={onRefreshBundles}
          />
        </div>

        {/* Right: Merkle Tree Visualizer & Inclusion Proof Explorer */}
        <div className="lg:col-span-7">
          <MerkleVisualizer bundle={selectedBundle} />
        </div>
      </div>
    </div>
  );
}
