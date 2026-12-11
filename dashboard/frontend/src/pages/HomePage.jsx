import React, { useState } from 'react';
import {
  ArrowRight,
  Activity,
  ShieldCheck,
  Terminal,
  Play,
  Pause,
  Layers,
  Lock,
  Cpu,
  UserCheck,
} from 'lucide-react';
import HeroSchematicSVG from '../components/HeroSchematicSVG';

const PIPELINE_STAGES = [
  {
    id: 'ingest',
    num: '01',
    title: 'Snapshotless Execution Ingestion',
    subtitle: 'Sub-millisecond telemetry & SHA-256 execution metadata',
    summary:
      'Every inverter and bus frame is hashed on arrival with caller identity, latency, and memory footprint—eliminating blind spots between traditional SCADA polling snapshots.',
    metrics: [
      { label: 'Rolling Buffer', value: '100 Frames / Node' },
      { label: 'Capture Overhead', value: '0.45 ms / Event' },
      { label: 'Digest Standard', value: 'SHA-256 Canonical' },
    ],
    ctaLabel: 'Watch Live Telemetry',
    targetTab: 'dashboard',
  },
  {
    id: 'attribute',
    num: '02',
    title: 'Rule-Primary & ML Attribution',
    subtitle: 'Deterministic ANSI/IEEE physics paired with Isolation Forest',
    summary:
      'Automated breaker isolation is governed strictly by deterministic physical rules (ANSI C84.1 voltage and IEEE 1547 frequency bounds). Isolation Forest provides an empirical 0–100 advisory risk score for human triage.',
    metrics: [
      { label: 'Breaker Authority', value: 'Physics Rule Engine' },
      { label: 'ML Role', value: 'Advisory Triage Only' },
      { label: 'Attack Vectors', value: '5 FDIA Profiles' },
    ],
    ctaLabel: 'Test in Attack Studio',
    targetTab: 'simulation',
  },
  {
    id: 'preserve',
    num: '03',
    title: 'WORM Merkle Chain Preservation',
    subtitle: 'Tamper-evident forensic bundles for regulatory audit',
    summary:
      'When an incident crosses threshold, the surrounding rolling window is sealed into an immutable Merkle tree with bit-level record hashes and per-leaf inclusion proofs.',
    metrics: [
      { label: 'Tree Structure', value: 'Binary SHA-256' },
      { label: 'Verification', value: '4-Point Bit Audit' },
      { label: 'Export Format', value: 'Signed JSON Bundle' },
    ],
    ctaLabel: 'Open Evidence Vault',
    targetTab: 'forensics',
  },
];

const ROLE_CARDS = [
  {
    id: 'operator',
    title: 'SOC Operator',
    badge: 'Live Triage',
    description: 'Monitor real-time bus waveforms, acknowledge alerts, and execute manual feeder isolation.',
  },
  {
    id: 'auditor',
    title: 'Forensic Auditor',
    badge: 'Read-Only',
    description: 'Inspect sealed WORM evidence bundles, verify SHA-256 Merkle proofs, and export audit JSON.',
  },
  {
    id: 'admin',
    title: 'System Admin',
    badge: 'Full Control',
    description: 'Full access across live operations, FDIA sabotage injection studio, and policy governance.',
  },
];

export default function HomePage({
  topology,
  alerts,
  bundles,
  isAutoSim,
  onToggleAutoSim,
  onStepSim,
  onNavigate,
  userRole,
  setUserRole,
}) {
  const [activeStageId, setActiveStageId] = useState('ingest');

  const buses = topology?.buses || [];
  const busCount = buses.length || 14;
  const activeAlertCount = (alerts || []).filter((a) => a.status === 'ACTIVE').length;
  const compromisedCount = buses.filter(
    (b) => b.status === 'SABOTAGED' || b.status === 'ALERT' || b.status === 'ISOLATED'
  ).length;
  const bundleCount = (bundles || []).length;

  const activeStage = PIPELINE_STAGES.find((s) => s.id === activeStageId) || PIPELINE_STAGES[0];

  return (
    <div className="page-stack">
      {/* Editorial Hero Band */}
      <section
        className="charcoal-panel animate-enter"
        style={{ padding: 'clamp(1.75rem, 4vw, 3.25rem)' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: '2.5rem',
            alignItems: 'center',
          }}
        >
          {/* Hero Copy */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <span
                className="font-mono"
                style={{
                  fontSize: '0.7rem',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#4ADE80',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span className="live-dot live-dot-pulse" style={{ backgroundColor: '#4ADE80' }} />
                IEEE 14-Bus Microgrid Forensics
              </span>

              <h1
                className="font-display"
                style={{
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.2rem)',
                  marginTop: '0.75rem',
                  color: '#F6F5F1',
                  lineHeight: 1.08,
                }}
              >
                Snapshotless Forensics for{' '}
                <span style={{ color: '#F87171', fontStyle: 'italic' }}>Microgrid Sabotage</span>
              </h1>
            </div>

            <p style={{ color: '#D2D6D3', fontSize: '1rem', maxWidth: '54ch', lineHeight: 1.65 }}>
              Detect stealthy False Data Injection Attacks across distributed solar PV and battery
              inverters, attribute physical rule violations in real time, and seal tamper-evident
              Merkle evidence chains without blind-spot snapshots.
            </p>

            {/* Primary Entry CTAs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem', paddingTop: '0.25rem' }}>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="btn btn-lg btn-crimson-on-dark"
              >
                <Activity size={17} aria-hidden="true" />
                <span>Operations Dashboard</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('forensics')}
                className="btn btn-lg btn-forest-on-dark"
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Evidence Vault</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('simulation')}
                className="btn btn-lg btn-paper-on-dark"
              >
                <Terminal size={17} aria-hidden="true" />
                <span>Attack Studio</span>
              </button>
            </div>
          </div>

          {/* Custom Schematic Visual */}
          <div>
            <HeroSchematicSVG
              activeNodes={busCount}
              alertCount={activeAlertCount}
              bundleCount={bundleCount}
            />
          </div>
        </div>
      </section>

      {/* Live Readiness Strip */}
      <section className="animate-enter-delay-1" aria-label="Live System Readiness">
        <div className="grid-kpi">
          <div className="editorial-card" style={{ padding: '1.4rem 1.5rem' }}>
            <span className="section-kicker">Monitored Topology</span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <span className="font-display tabular-nums" style={{ fontSize: '1.9rem', color: 'var(--charcoal-950)' }}>
                {busCount} Buses
              </span>
              <span className="status-pill status-nominal">
                {busCount - compromisedCount} Nominal
              </span>
            </div>
          </div>

          <div className="editorial-card" style={{ padding: '1.4rem 1.5rem' }}>
            <span className="section-kicker">Active Incidents</span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <span
                className="font-display tabular-nums"
                style={{
                  fontSize: '1.9rem',
                  color: activeAlertCount > 0 ? 'var(--crimson)' : 'var(--charcoal-950)',
                }}
              >
                {activeAlertCount} Flagged
              </span>
              <span className={`status-pill ${activeAlertCount > 0 ? 'status-critical' : 'status-nominal'}`}>
                {activeAlertCount > 0 ? 'Attention' : 'Clear'}
              </span>
            </div>
          </div>

          <div className="editorial-card" style={{ padding: '1.4rem 1.5rem' }}>
            <span className="section-kicker">WORM Evidence Vault</span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <span className="font-display tabular-nums" style={{ fontSize: '1.9rem', color: 'var(--forest)' }}>
                {bundleCount} Sealed
              </span>
              <span className="status-pill status-charcoal font-mono">SHA-256</span>
            </div>
          </div>

          <div className="editorial-card" style={{ padding: '1.4rem 1.5rem' }}>
            <span className="section-kicker">Telemetry Engine</span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', marginTop: '0.6rem' }}>
              <button
                type="button"
                onClick={onToggleAutoSim}
                className={`btn btn-sm ${isAutoSim ? 'btn-forest is-active' : 'btn-charcoal'}`}
                style={{ flex: 1 }}
              >
                {isAutoSim ? <Pause size={14} /> : <Play size={14} />}
                <span>{isAutoSim ? 'Running (1s)' : 'Start Stream'}</span>
              </button>
              <button
                type="button"
                onClick={onStepSim}
                className="btn btn-sm btn-crimson"
                title="Advance one simulation frame"
              >
                Step +1
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3-Stage Forensic Architecture */}
      <section className="editorial-card animate-enter-delay-2" style={{ padding: 'clamp(1.5rem, 3vw, 2.5rem)' }}>
        <div className="section-header">
          <div>
            <span className="section-kicker">System Architecture</span>
            <h2 className="font-display" style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)' }}>
              Three-Stage Forensic Custody Pipeline
            </h2>
          </div>
          <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>
            Select a stage to inspect operational guarantees
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '1.75rem',
            alignItems: 'start',
          }}
        >
          {/* Stage Selector List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {PIPELINE_STAGES.map((stage) => {
              const isSelected = stage.id === activeStageId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStageId(stage.id)}
                  className={`btn ${isSelected ? 'btn-crimson is-active' : 'btn-charcoal'}`}
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '1rem 1.15rem',
                    height: 'auto',
                    whiteSpace: 'normal',
                  }}
                >
                  <span
                    className="font-mono tabular-nums"
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      paddingRight: '0.65rem',
                      borderRight: '1px solid currentColor',
                      marginRight: '0.45rem',
                    }}
                  >
                    {stage.num}
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.15rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{stage.title}</span>
                    <span style={{ fontSize: '0.75rem', opacity: 0.78, fontWeight: 400 }}>{stage.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stage Detail Panel */}
          <div
            style={{
              backgroundColor: 'var(--paper-base)',
              border: '1px solid var(--rule-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.5rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span className="status-pill status-charcoal font-mono">STAGE {activeStage.num}</span>
                {activeStage.id === 'ingest' && <Cpu size={18} color="var(--charcoal-700)" />}
                {activeStage.id === 'attribute' && <Layers size={18} color="var(--crimson)" />}
                {activeStage.id === 'preserve' && <Lock size={18} color="var(--forest)" />}
              </div>

              <h3 className="font-display" style={{ fontSize: '1.4rem', marginBottom: '0.6rem' }}>
                {activeStage.title}
              </h3>
              <p style={{ color: 'var(--charcoal-700)', fontSize: '0.925rem', lineHeight: 1.65 }}>
                {activeStage.summary}
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '0.875rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--rule-hairline)',
              }}
            >
              {activeStage.metrics.map((m) => (
                <div key={m.label}>
                  <span className="section-kicker" style={{ marginBottom: '0.2rem' }}>{m.label}</span>
                  <span className="font-mono tabular-nums" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--charcoal-950)' }}>
                    {m.value}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => onNavigate(activeStage.targetTab)}
                className="btn btn-forest"
              >
                <span>{activeStage.ctaLabel}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Elevated Operational Role Selector */}
      <section className="editorial-card" style={{ padding: 'clamp(1.5rem, 3vw, 2.5rem)' }}>
        <div className="section-header">
          <div>
            <span className="section-kicker">Operational Governance</span>
            <h2 className="font-display" style={{ fontSize: 'clamp(1.35rem, 2.2vw, 1.75rem)', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <UserCheck size={20} color="var(--forest)" aria-hidden="true" />
              <span>Active Access Perspective</span>
            </h2>
          </div>
          <p style={{ fontSize: '0.825rem', color: 'var(--charcoal-500)', maxWidth: '46ch' }}>
            Rule-Engine Primary Fallback ensures ML advisory scores never trip breakers autonomously.
          </p>
        </div>

        <div className="grid-roles" role="radiogroup" aria-label="Select Operator Role">
          {ROLE_CARDS.map((role) => {
            const isSelected = userRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setUserRole(role.id)}
                className={`btn ${isSelected ? 'btn-forest is-active' : 'btn-charcoal'}`}
                style={{
                  width: '100%',
                  height: 'auto',
                  padding: '1.25rem 1.35rem',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  whiteSpace: 'normal',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'inherit' }}>
                    {role.title}
                  </span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '0.6875rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: 'var(--radius-xs)',
                      border: '1px solid currentColor',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {isSelected ? 'Active' : role.badge}
                  </span>
                </div>

                <p style={{ fontSize: '0.8125rem', fontWeight: 400, lineHeight: 1.55, opacity: 0.86 }}>
                  {role.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
