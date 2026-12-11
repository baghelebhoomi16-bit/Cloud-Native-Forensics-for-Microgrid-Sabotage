import React from 'react';
import AttackSimulatorPanel from '../components/AttackSimulatorPanel';
import MicrogridTopology from '../components/MicrogridTopology';

export default function SimulationPage({
  topology,
  selectedNode,
  onSelectNode,
  onStep,
  onInject,
  onClear,
  isAutoSim,
  onToggleAutoSim,
  onIsolateNode,
  onReconnectNode,
  userRole,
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
        <span className="section-kicker">Red-Team Sandbox</span>
        <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.35rem)' }}>
          FDIA Sabotage Studio
        </h1>
      </div>

      <AttackSimulatorPanel
        onStep={onStep}
        onInject={onInject}
        onClear={onClear}
        isAutoSim={isAutoSim}
        onToggleAutoSim={onToggleAutoSim}
      />

      <MicrogridTopology
        topology={topology}
        selectedNode={selectedNode}
        onSelectNode={onSelectNode}
        onIsolateNode={onIsolateNode}
        onReconnectNode={onReconnectNode}
        userRole={userRole}
      />
    </div>
  );
}
