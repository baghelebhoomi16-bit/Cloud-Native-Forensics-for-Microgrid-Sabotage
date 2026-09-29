import React from 'react';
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
  userRole
}) {
  return (
    <div className="space-y-6">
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <TelemetryCharts nodeWindow={nodeWindow} selectedNode={selectedNode} />
        </div>
        <div className="lg:col-span-5">
          <AlertFeed
            alerts={alerts}
            onTriageAlert={onTriageAlert}
            onInspectBundle={onInspectBundle}
            userRole={userRole}
          />
        </div>
      </div>
    </div>
  );
}
