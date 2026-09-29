import React from 'react';
import { AlertTriangle, ShieldCheck, Check, Ban, Eye, HelpCircle, ExternalLink } from 'lucide-react';

export default function AlertFeed({ alerts, onTriageAlert, onInspectBundle, userRole }) {
  if (!alerts || alerts.length === 0) {
    return (
      <div className="glass-panel p-5 text-center text-slate-500">
        <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-400/60" />
        <p className="text-sm font-medium text-slate-300">No Active Forensics Alerts</p>
        <p className="text-xs text-slate-500">All 14 microgrid nodes operating within physical tolerances</p>
      </div>
    );
  }

  const getSeverityBadge = (sev) => {
    if (sev === 'CRITICAL') return <span className="badge badge-critical">CRITICAL</span>;
    if (sev === 'WARNING') return <span className="badge badge-warning">WARNING</span>;
    return <span className="badge badge-cyan">INFO</span>;
  };

  const getPolicyBadge = (policy) => {
    if (policy === 'AUTO_ISOLATE') {
      return (
        <span className="badge bg-red-600/30 text-red-200 border border-red-500/50">
          Breaker Tripped (Rule Primary)
        </span>
      );
    }
    if (policy === 'HUMAN_REVIEW') {
      return (
        <span className="badge bg-amber-500/20 text-amber-300 border border-amber-500/40">
          SOC Review Required
        </span>
      );
    }
    return <span className="badge badge-cyan">Log Only</span>;
  };

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="font-semibold text-sm text-slate-100">Live Incident & Sabotage Feed</h3>
          <span className="badge badge-critical text-[10px] py-0.5">{alerts.length} Flagged</span>
        </div>
        <span className="text-[11px] text-slate-400">Attribution Engine & Policy Decisions</span>
      </div>

      {/* Fallback Architecture Status Banner */}
      <div className="mb-3 px-3 py-1.5 rounded-lg bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between text-[11px] text-indigo-200">
        <span><strong className="text-indigo-400">Operating Policy:</strong> Rule-Engine Primary. Automated breaker trips are strictly physics-governed (ANSI/IEEE).</span>
        <span className="text-[10px] text-indigo-300/80 font-mono">ML = Advisory</span>
      </div>

      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
        {alerts.slice().reverse().map((alert) => {
          const isResolved = alert.status === 'RESOLVED' || alert.status === 'DISMISSED';

          return (
            <div
              key={alert.alert_id}
              className={`p-3.5 rounded-xl border transition-all ${
                alert.policy_recommendation === 'AUTO_ISOLATE'
                  ? 'border-red-500/40 bg-red-950/20'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
              }`}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {getSeverityBadge(alert.severity)}
                  {getPolicyBadge(alert.policy_recommendation)}
                  <span className="font-mono text-xs font-bold text-slate-200">{alert.node_id}</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {new Date(alert.timestamp * 1000).toLocaleTimeString()}
                  </span>
                </div>

                {/* Empirical Anomaly Risk Score Badge with Documented Caveat Tooltip */}
                <div className="relative group flex items-center gap-1.5 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">ML Advisory:</span>
                  <span className={`font-mono text-xs font-bold ${alert.risk_score > 85 ? 'text-red-400' : alert.risk_score >= 40 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {alert.risk_score?.toFixed(1)} / 100
                  </span>
                  <HelpCircle className="w-3 h-3 text-slate-500 cursor-pointer" />
                  
                  {/* Tooltip */}
                  <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover:block w-72 p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] text-slate-300 shadow-xl z-50">
                    <p className="font-semibold text-cyan-400 mb-0.5">Empirical Anomaly Risk Score (Advisory)</p>
                    <p className="leading-tight text-slate-400 mb-1">
                      Calculated from Isolation Forest tree partition depth. Heuristic metric; not a calibrated Bayesian posterior probability.
                    </p>
                    <p className="leading-tight text-amber-300/80 border-t border-slate-800 pt-1">
                      Under Rule-Engine Primary Fallback, this score guides operator triage but CANNOT trip breakers autonomously.
                    </p>
                  </div>
                </div>
              </div>

              {/* Physical Rule Violations */}
              {alert.rule_violations && alert.rule_violations.length > 0 && (
                <div className="mb-2.5 bg-slate-950/50 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-[10px] font-semibold text-slate-400 block mb-1">Triggered Physical Rules:</span>
                  <ul className="text-xs space-y-0.5 text-amber-300/90 font-mono">
                    {alert.rule_violations.map((v, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        {v}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Remediation Note if auto-isolated */}
              {alert.remediation && (
                <p className="text-xs text-red-300/90 mb-2 font-mono bg-red-500/10 px-2 py-1 rounded border border-red-500/20">
                  {alert.remediation}
                </p>
              )}

              {/* Action Toolbar */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                {/* Evidence Bundle Link */}
                {alert.evidence_bundle_id ? (
                  <button
                    onClick={() => onInspectBundle(alert.evidence_bundle_id)}
                    className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-mono text-[11px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Merkle Bundle: {alert.evidence_bundle_id.slice(0, 18)}...
                  </button>
                ) : (
                  <span className="text-slate-500 text-[11px]">Sealing in progress...</span>
                )}

                {/* Triage buttons for operator */}
                {!isResolved && userRole !== 'auditor' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onTriageAlert(alert.alert_id, 'ACKNOWLEDGE')}
                      className="btn btn-ghost py-1 px-2.5 text-[11px]"
                      title="Acknowledge incident"
                    >
                      <Check className="w-3 h-3 text-emerald-400" />
                      Ack
                    </button>
                    <button
                      onClick={() => onTriageAlert(alert.alert_id, 'ISOLATE')}
                      className="btn btn-danger py-1 px-2.5 text-[11px]"
                      title="Confirm Sabotage & Isolate Feeder"
                    >
                      <Ban className="w-3 h-3" />
                      Isolate
                    </button>
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
