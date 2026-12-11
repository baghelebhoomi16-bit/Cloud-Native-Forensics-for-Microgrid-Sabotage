import React from 'react';
import { Play, Pause, StepForward } from 'lucide-react';
import MicrogridTopology from '../components/MicrogridTopology';
import TelemetryCharts from '../components/TelemetryCharts';
import AlertFeed from '../components/AlertFeed';

export default function DashboardPage({
  topology,
  selectedNode,
  onSelectNode,
  nodeWindow,
  alerts,
  onTriageAlert,
  onInspectBundle,
  onIsolateNode,
  onReconnectNode,
  userRole,
  bundles = [],
  isAutoSim,
  onToggleAutoSim,
  onStepSim,
}) {
  const buses = topology?.buses || [];
  const nominalCount = buses.filter((b) => b.status === 'NOMINAL').length;
  const compromisedCount = buses.filter(
    (b) => b.status === 'SABOTAGED' || b.status === 'ALERT' || b.status === 'ISOLATED'
  ).length;
  const activeAlerts = (alerts || []).filter((a) => a.status === 'ACTIVE').length;
  const latestAlertRisk =
    alerts && alerts.length > 0 ? alerts[alerts.length - 1].risk_score?.toFixed(1) : '0.0';

  return (
    <div className="page-stack">
      {/* Page Title & Stream Controls */}
      <div
        className="animate-enter"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '1.25rem',
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--rule-hairline)',
        }}
      >
        <div>
          <span className="section-kicker">SOC Operations Center</span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)' }}>
            Live Microgrid Telemetry &amp; Attribution
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={onStepSim}
            className="btn btn-sm btn-charcoal"
          >
            <StepForward size={14} aria-hidden="true" />
            <span>Step +1 Frame</span>
          </button>
          <button
            type="button"
            onClick={onToggleAutoSim}
            className={`btn btn-sm ${isAutoSim ? 'btn-forest is-active' : 'btn-crimson'}`}
          >
            {isAutoSim ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>{isAutoSim ? 'Pause Auto-Sim' : 'Run Auto-Sim'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid-kpi animate-enter-delay-1">
        <div className="editorial-card" style={{ padding: '1.35rem 1.45rem' }}>
          <span className="section-kicker">Bus Health</span>
          <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.45rem' }}>
            <span className="font-display" style={{ fontSize: '1.75rem' }}>
              {nominalCount} / {buses.length || 14}
            </span>
            <span className={`status-pill ${compromisedCount > 0 ? 'status-critical' : 'status-nominal'}`}>
              {compromisedCount > 0 ? `${compromisedCount} Flagged` : 'Nominal'}
            </span>
          </div>
        </div>

        <div className="editorial-card" style={{ padding: '1.35rem 1.45rem' }}>
          <span className="section-kicker">Active Alerts</span>
          <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.45rem' }}>
            <span className="font-display" style={{ fontSize: '1.75rem', color: activeAlerts > 0 ? 'var(--crimson)' : 'var(--charcoal-950)' }}>
              {activeAlerts}
            </span>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>
              {(alerts || []).length} total logged
            </span>
          </div>
        </div>

        <div className="editorial-card" style={{ padding: '1.35rem 1.45rem' }}>
          <span className="section-kicker">Latest ML Advisory</span>
          <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.45rem' }}>
            <span className="font-display" style={{ fontSize: '1.75rem' }}>{latestAlertRisk}</span>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>
              / 100.0
            </span>
          </div>
        </div>

        <div className="editorial-card" style={{ padding: '1.35rem 1.45rem' }}>
          <span className="section-kicker">Sealed Bundles</span>
          <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.45rem' }}>
            <span className="font-display" style={{ fontSize: '1.75rem', color: 'var(--forest)' }}>
              {bundles.length}
            </span>
            <span className="status-pill status-nominal">WORM Vault</span>
          </div>
        </div>
      </div>

      {/* 1. Topology & Grid State */}
      <MicrogridTopology
        topology={topology}
        selectedNode={selectedNode}
        onSelectNode={onSelectNode}
        onIsolateNode={onIsolateNode}
        onReconnectNode={onReconnectNode}
        userRole={userRole}
      />

      {/* 2. Waveforms & Live Feed Split */}
      <div className="grid-split-main">
        <TelemetryCharts nodeWindow={nodeWindow} selectedNode={selectedNode} />
        <AlertFeed
          alerts={alerts}
          onTriageAlert={onTriageAlert}
          onInspectBundle={onInspectBundle}
          userRole={userRole}
        />
      </div>
    </div>
  );
}
