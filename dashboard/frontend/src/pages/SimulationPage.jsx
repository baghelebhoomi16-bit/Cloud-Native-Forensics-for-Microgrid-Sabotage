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
  userRole
}) {
  return (
    <div className="space-y-6">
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
