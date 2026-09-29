import React, { useState } from 'react';
import { GitCommit, Layers, ShieldCheck, Hash, ArrowUpRight } from 'lucide-react';

export default function MerkleVisualizer({ bundle }) {
  const [selectedLeafIdx, setSelectedLeafIdx] = useState(
    bundle?.flagged_indices?.[0] ?? 0
  );

  if (!bundle) {
    return (
      <div className="glass-panel p-6 text-center text-slate-500">
        <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Select an evidence bundle to visualize its cryptographic Merkle tree</p>
      </div>
    );
  }

  const leaves = bundle.leaf_hashes || [];
  const root = bundle.merkle_root || '';
  const proofs = bundle.inclusion_proofs || {};
  const currentProof = proofs[String(selectedLeafIdx)] || [];

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <GitCommit className="w-4 h-4 text-cyan-400" />
          <h3 className="font-semibold text-sm text-slate-100">Cryptographic Merkle Tree Structure</h3>
        </div>
        <span className="badge badge-cyan text-xs font-mono">{bundle.leaf_count} Leaves Sealed</span>
      </div>

      {/* Root Hash Display */}
      <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/40 mb-5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-cyan-400 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Merkle Root (SHA-256)
          </span>
          <span className="text-[10px] text-cyan-300 font-mono">Top of Chain of Custody</span>
        </div>
        <p className="font-mono text-xs text-cyan-200 break-all select-all font-bold">
          {root}
        </p>
      </div>

      {/* Audit Path & Proof Walkthrough for selected leaf */}
      <div className="mb-5 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4 text-amber-400" />
            Audit Path for Leaf #{selectedLeafIdx} {bundle.flagged_indices?.includes(selectedLeafIdx) && <span className="text-red-400 font-bold">(Sabotage Flagged)</span>}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">{currentProof.length} Sibling Hashes</span>
        </div>

        {currentProof.length > 0 ? (
          <div className="space-y-1.5 font-mono text-[11px]">
            {currentProof.map((step, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-slate-950/60 p-1.5 rounded border border-slate-800/80">
                <span className="text-slate-500 text-[10px]">Level {idx + 1} ({step.direction}):</span>
                <span className="text-slate-300 truncate">{step.sibling}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">Select a leaf below to inspect its cryptographic inclusion path.</p>
        )}
      </div>

      {/* Leaf Hash Grid */}
      <div>
        <span className="text-xs font-semibold text-slate-400 block mb-2">Leaf Records (Click to inspect proof):</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
          {leaves.map((leaf, idx) => {
            const isFlagged = bundle.flagged_indices?.includes(idx);
            const isSelected = selectedLeafIdx === idx;

            return (
              <div
                key={idx}
                onClick={() => setSelectedLeafIdx(idx)}
                className={`p-2 rounded-lg border cursor-pointer font-mono text-[11px] transition-all ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200'
                    : isFlagged
                    ? 'border-red-500/50 bg-red-950/20 text-red-300 hover:border-red-400'
                    : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[10px]">Leaf #{idx}</span>
                  {isFlagged && <span className="badge badge-critical text-[9px] py-0">Flagged</span>}
                </div>
                <p className="truncate text-[10px] text-slate-400">{leaf}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
