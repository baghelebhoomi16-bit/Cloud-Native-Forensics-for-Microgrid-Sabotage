import React, { useState } from 'react';
import { ShieldCheck, Download, CheckCircle2, XCircle, Search, RefreshCw, AlertCircle } from 'lucide-react';

export default function EvidenceBundleViewer({ bundles, onSelectBundle, selectedBundleId, onRefresh }) {
  const [verificationResult, setVerificationResult] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerify = async (bundleId) => {
    setIsVerifying(true);
    setVerificationResult(null);
    try {
      const res = await fetch('/api/v1/dashboard/evidence/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundle_id: bundleId })
      });
      const data = await res.json();
      setVerificationResult(data);
    } catch (err) {
      setVerificationResult({
        is_valid: false,
        details: [`Network/verification error: ${err.message}`]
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
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <div>
          <h3 className="font-semibold text-sm text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            WORM Evidence Vault & Independent Verifier
          </h3>
          <p className="text-xs text-slate-400">Cryptographically immutable evidence bundles for legal & regulatory scrutiny</p>
        </div>
        <button onClick={onRefresh} className="btn btn-ghost py-1 px-2.5 text-xs">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Bundle Catalog List */}
      <div className="space-y-3 mb-5 max-h-64 overflow-y-auto pr-1">
        {(!bundles || bundles.length === 0) ? (
          <p className="text-xs text-slate-500 italic p-3 text-center">No sealed evidence bundles in vault.</p>
        ) : (
          bundles.map((bundle) => {
            const isSelected = selectedBundleId === bundle.bundle_id;

            return (
              <div
                key={bundle.bundle_id}
                onClick={() => onSelectBundle(bundle.bundle_id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-950/20'
                    : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-slate-200">{bundle.bundle_id}</span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(bundle.created_at * 1000).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="text-slate-400 font-mono">Leaves: <span className="text-slate-200">{bundle.leaf_count}</span></span>
                  <span className="text-slate-400 font-mono truncate max-w-[280px]">
                    Root: <span className="text-cyan-300">{bundle.merkle_root?.slice(0, 16)}...</span>
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => handleVerify(bundle.bundle_id)}
                    disabled={isVerifying}
                    className="btn btn-primary py-1 px-3 text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify Integrity
                  </button>
                  <button
                    onClick={() => handleDownload(bundle.bundle_id)}
                    className="btn btn-ghost py-1 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Bundle
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Verification Results Panel */}
      {verificationResult && (
        <div className={`p-4 rounded-xl border ${verificationResult.is_valid ? 'bg-emerald-950/20 border-emerald-500/40' : 'bg-red-950/20 border-red-500/50'}`}>
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <span className="font-semibold text-sm flex items-center gap-2">
              {verificationResult.is_valid ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span className="text-emerald-300">Cryptographic Verification Passed</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-400" />
                  <span className="text-red-300">Tamper Detected / Verification Failed</span>
                </>
              )}
            </span>
            <span className="text-xs font-mono text-slate-400">{verificationResult.leaf_count} records checked</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-3">
            <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Header Seal:</span>
              <span className={verificationResult.seal_valid ? 'text-emerald-400' : 'text-red-400'}>
                {verificationResult.seal_valid ? 'VALID' : 'TAMPERED'}
              </span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Record Bit-Level:</span>
              <span className={verificationResult.records_intact ? 'text-emerald-400' : 'text-red-400'}>
                {verificationResult.records_intact ? 'INTACT' : 'TAMPERED'}
              </span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Merkle Root:</span>
              <span className={verificationResult.root_matches ? 'text-emerald-400' : 'text-red-400'}>
                {verificationResult.root_matches ? 'MATCH' : 'MISMATCH'}
              </span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Inclusion Proofs:</span>
              <span className={verificationResult.proofs_valid ? 'text-emerald-400' : 'text-red-400'}>
                {verificationResult.proofs_valid ? 'VALID' : 'FAILED'}
              </span>
            </div>
          </div>

          <div className="p-2 bg-slate-950/60 rounded text-[11px] font-mono text-slate-300">
            <span className="text-slate-500 block mb-0.5">Recomputed Merkle Root:</span>
            <span className="break-all text-cyan-300">{verificationResult.recomputed_root}</span>
          </div>
        </div>
      )}
    </div>
  );
}
