import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  XOctagon,
  ShieldCheck,
  Check,
  Ban,
  HelpCircle,
  ExternalLink,
  Search,
  ChevronDown,
} from 'lucide-react';

function classifyAlertCategory(alert) {
  if (alert.severity === 'ERROR') return 'ERROR';
  if (alert.severity === 'CRITICAL' || alert.policy_recommendation === 'AUTO_ISOLATE') {
    return 'ATTACK';
  }
  return 'WARNING';
}

function getPlainHeadline(alert, category) {
  if (category === 'ATTACK') {
    if (alert.policy_recommendation === 'AUTO_ISOLATE') {
      return `Critical physical limit breached on ${alert.node_id} — feeder isolated automatically.`;
    }
    return `High-severity sabotage signature detected on ${alert.node_id}.`;
  }
  if (category === 'ERROR') {
    return `Telemetry integrity or subsystem fault reported on ${alert.node_id}.`;
  }
  return `Anomalous telemetry drift flagged on ${alert.node_id} for operator review.`;
}

function getActionSummary(alert) {
  if (alert.remediation) return alert.remediation;
  if (alert.policy_recommendation === 'AUTO_ISOLATE') {
    return 'Automated Action: Breaker tripped by Physics Rule Engine.';
  }
  if (alert.policy_recommendation === 'HUMAN_REVIEW') {
    return 'Recommended Action: Review waveforms and acknowledge or isolate feeder.';
  }
  return 'Recommended Action: Monitor rolling telemetry window.';
}

export default function AlertFeed({ alerts, onTriageAlert, onInspectBundle, userRole }) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPolicyNote, setShowPolicyNote] = useState(false);
  const [expandedIds, setExpandedIds] = useState({});

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredAlerts = useMemo(() => {
    const list = (alerts || []).slice().reverse();
    return list.filter((a) => {
      const cat = classifyAlertCategory(a);
      const matchesCat = categoryFilter === 'ALL' || cat === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQ =
        !q ||
        a.node_id?.toLowerCase().includes(q) ||
        a.policy_recommendation?.toLowerCase().includes(q) ||
        (a.rule_violations || []).some((v) => v.toLowerCase().includes(q));
      return matchesCat && matchesQ;
    });
  }, [alerts, categoryFilter, searchTerm]);

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.85rem)' }}>
      <div className="section-header">
        <div>
          <span className="section-kicker">Attribution Engine</span>
          <h2 className="font-display" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <span>Incident &amp; Sabotage Feed</span>
            <span className={`status-pill ${(alerts?.length || 0) > 0 ? 'status-attack' : 'status-nominal'} tabular-nums`}>
              {alerts?.length || 0} Logged
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowPolicyNote((prev) => !prev)}
          className="btn btn-sm btn-charcoal"
          aria-expanded={showPolicyNote}
        >
          <HelpCircle size={14} aria-hidden="true" />
          <span>Policy Info</span>
        </button>
      </div>

      {showPolicyNote && (
        <div
          style={{
            marginBottom: '1.25rem',
            padding: '0.95rem 1.1rem',
            backgroundColor: 'var(--paper-base)',
            borderLeft: '2px solid var(--forest)',
            borderTop: '1px solid var(--rule-hairline)',
            borderRight: '1px solid var(--rule-hairline)',
            borderBottom: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-xs)',
            fontSize: '0.82rem',
            lineHeight: 1.55,
            color: 'var(--charcoal-700)',
          }}
        >
          <strong style={{ color: 'var(--charcoal-950)' }}>Rule-Engine Primary Fallback:</strong>{' '}
          Automated breaker trips are strictly physics-governed (ANSI C84.1 / IEEE 1547).
          Isolation Forest risk scores serve as an empirical triage advisory and cannot trip breakers autonomously.
        </div>
      )}

      {/* Quick Severity Filter Pills + Search */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.35rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: 'All', variant: 'btn-charcoal' },
            { id: 'ATTACK', label: 'Attacks', variant: 'btn-crimson' },
            { id: 'ERROR', label: 'Errors', variant: 'btn-crimson' },
            { id: 'WARNING', label: 'Warnings', variant: 'btn-charcoal' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setCategoryFilter(pill.id)}
              className={`btn btn-sm ${pill.variant} ${categoryFilter === pill.id ? 'is-active' : ''}`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', flex: '1 1 170px', maxWidth: '230px' }}>
          <Search
            size={13}
            color="var(--charcoal-500)"
            style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search node or rule..."
            aria-label="Search alerts"
            className="editorial-input"
            style={{ paddingLeft: '2rem', minHeight: '36px', fontSize: '0.78rem' }}
          />
        </div>
      </div>

      {/* Feed List */}
      {!alerts || alerts.length === 0 ? (
        <div
          style={{
            padding: '3rem 1.25rem',
            textAlign: 'center',
            backgroundColor: 'var(--paper-base)',
            border: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <ShieldCheck size={28} color="var(--forest)" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--charcoal-950)' }}>
            No Active Forensic Incidents
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--charcoal-500)', marginTop: '0.25rem' }}>
            All 14 microgrid buses are operating within physical tolerances.
          </p>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <p style={{ fontSize: '0.85rem', color: 'var(--charcoal-500)', textAlign: 'center', padding: '2rem' }}>
          No incidents match the selected severity filter.
        </p>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.1rem',
            maxHeight: '560px',
            overflowY: 'auto',
            paddingRight: '0.25rem',
          }}
        >
          {filteredAlerts.map((alert) => {
            const category = classifyAlertCategory(alert);
            const isResolved = alert.status === 'RESOLVED' || alert.status === 'DISMISSED' || alert.status === 'ACKNOWLEDGE';
            const isExpanded = !!expandedIds[alert.alert_id];

            const badgeClass =
              category === 'ATTACK'
                ? 'status-attack'
                : category === 'ERROR'
                ? 'status-error'
                : 'status-warning';

            const BadgeIcon =
              category === 'ATTACK'
                ? ShieldAlert
                : category === 'ERROR'
                ? XOctagon
                : AlertTriangle;

            return (
              <article
                key={alert.alert_id}
                style={{
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${category === 'ATTACK' || category === 'ERROR' ? 'var(--crimson)' : 'var(--rule-strong)'}`,
                  backgroundColor: category === 'ATTACK' ? 'var(--crimson-tint)' : 'var(--paper-base)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                {/* Top Meta Row: Category Badge + Target Node + Timestamp */}
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`status-pill ${badgeClass}`}>
                      <BadgeIcon size={11} aria-hidden="true" />
                      {category}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--charcoal-950)' }}>
                      {alert.node_id} · Bus {alert.bus_id !== undefined ? alert.bus_id + 1 : '--'}
                    </span>
                  </div>

                  <span className="font-mono tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
                    {new Date(alert.timestamp * 1000).toLocaleTimeString()}
                  </span>
                </div>

                {/* Plain-Language Breakdown */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <h3 className="font-display" style={{ fontSize: '1.05rem', color: 'var(--charcoal-950)', lineHeight: 1.3 }}>
                    {getPlainHeadline(alert, category)}
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--charcoal-700)', lineHeight: 1.5 }}>
                    {getActionSummary(alert)}
                  </p>
                </div>

                {/* Collapsible Technical Details Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleExpanded(alert.alert_id)}
                    className="btn btn-sm btn-charcoal"
                    aria-expanded={isExpanded}
                  >
                    <span>{isExpanded ? 'Hide Technical Details' : 'View Technical Details'}</span>
                    <ChevronDown
                      size={13}
                      style={{
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform var(--transition-fast)',
                      }}
                    />
                  </button>

                  {isExpanded && (
                    <div className="disclosure-content">
                      <div className="font-mono tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginBottom: '0.6rem', color: 'var(--charcoal-700)' }}>
                        <span>ML Advisory Score:</span>
                        <strong style={{ color: alert.risk_score > 85 ? 'var(--crimson)' : 'var(--charcoal-950)' }}>
                          {alert.risk_score?.toFixed(1)} / 100
                        </strong>
                      </div>

                      {alert.rule_violations && alert.rule_violations.length > 0 ? (
                        <ul className="font-mono" style={{ listStyle: 'none', fontSize: '0.72rem', color: 'var(--charcoal-900)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          {alert.rule_violations.map((v, i) => (
                            <li key={i}>• {v}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
                          Flagged by multivariate Isolation Forest score.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid var(--rule-hairline)',
                  }}
                >
                  {alert.evidence_bundle_id ? (
                    <button
                      type="button"
                      onClick={() => onInspectBundle(alert.evidence_bundle_id)}
                      className="btn btn-sm btn-forest"
                    >
                      <ExternalLink size={12} aria-hidden="true" />
                      <span>Inspect Evidence</span>
                    </button>
                  ) : (
                    <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
                      Sealing bundle…
                    </span>
                  )}

                  {!isResolved && userRole !== 'auditor' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => onTriageAlert(alert.alert_id, 'ACKNOWLEDGE')}
                        className="btn btn-sm btn-forest"
                      >
                        <Check size={12} aria-hidden="true" />
                        <span>Ack</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onTriageAlert(alert.alert_id, 'ISOLATE')}
                        className="btn btn-sm btn-crimson"
                      >
                        <Ban size={12} aria-hidden="true" />
                        <span>Isolate</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
