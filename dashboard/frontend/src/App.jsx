import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ForensicsPage from './pages/ForensicsPage';
import SimulationPage from './pages/SimulationPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [userRole, setUserRole] = useState('operator');
  const [topology, setTopology] = useState(null);
  const [selectedNode, setSelectedNode] = useState('node_3');
  const [nodeWindow, setNodeWindow] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [selectedBundle, setSelectedBundle] = useState(null);
  const [isAutoSim, setIsAutoSim] = useState(false);

  // 1. Fetch Topology, Alerts & Bundles periodically
  const fetchGridData = async () => {
    try {
      const [topRes, altRes, bunRes] = await Promise.all([
        fetch('/api/v1/dashboard/topology'),
        fetch('/api/v1/dashboard/alerts'),
        fetch('/api/v1/dashboard/evidence/bundles'),
      ]);

      if (topRes.ok) setTopology(await topRes.json());
      if (altRes.ok) setAlerts(await altRes.json());
      if (bunRes.ok) {
        const bList = await bunRes.json();
        setBundles(bList);
        if (!selectedBundle && bList.length > 0) {
          fetchBundleDetails(bList[bList.length - 1].bundle_id);
        }
      }
    } catch (err) {
      console.warn('Backend sync polling:', err.message);
    }
  };

  // 2. Fetch Rolling Window for Selected Node
  const fetchNodeWindow = async (nodeId) => {
    try {
      const res = await fetch(`/api/v1/dashboard/nodes/${nodeId}/window?count=40`);
      if (res.ok) {
        const data = await res.json();
        setNodeWindow(data);
      }
    } catch (err) {
      console.warn('Node window fetch error:', err.message);
    }
  };

  // 3. Fetch Full Bundle Details
  const fetchBundleDetails = async (bundleId) => {
    try {
      const res = await fetch(`/api/v1/dashboard/evidence/bundles/${bundleId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedBundle(data);
      }
    } catch (err) {
      console.warn('Bundle details fetch error:', err.message);
    }
  };

  useEffect(() => {
    fetchGridData();
    const interval = setInterval(fetchGridData, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedNode) {
      fetchNodeWindow(selectedNode);
      const interval = setInterval(() => fetchNodeWindow(selectedNode), 1200);
      return () => clearInterval(interval);
    }
  }, [selectedNode]);

  // Actions
  const handleTriageAlert = async (alertId, action) => {
    try {
      const res = await fetch(`/api/v1/dashboard/alerts/${alertId}/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) fetchGridData();
    } catch (err) {
      alert(`Triage failed: ${err.message}`);
    }
  };

  const handleIsolateNode = async (nodeId) => {
    try {
      const res = await fetch(`/api/v1/nodes/${nodeId}/isolate`, { method: 'POST' });
      if (res.ok) fetchGridData();
    } catch (err) {
      alert(`Isolate failed: ${err.message}`);
    }
  };

  const handleReconnectNode = async (nodeId) => {
    try {
      const res = await fetch(`/api/v1/nodes/${nodeId}/reconnect`, { method: 'POST' });
      if (res.ok) fetchGridData();
    } catch (err) {
      alert(`Reconnect failed: ${err.message}`);
    }
  };

  const handleStepSim = async () => {
    try {
      await fetch('/api/v1/simulation/step', { method: 'POST' });
      fetchGridData();
      if (selectedNode) fetchNodeWindow(selectedNode);
    } catch (err) {
      console.warn(err);
    }
  };

  const handleInjectAttack = async (payload) => {
    try {
      const query = new URLSearchParams(payload).toString();
      const res = await fetch(`/api/v1/simulation/inject?${query}`, { method: 'POST' });
      const data = await res.json();
      fetchGridData();
      if (selectedNode) fetchNodeWindow(selectedNode);
      return data;
    } catch (err) {
      alert(`Attack injection failed: ${err.message}`);
    }
  };

  const handleClearAttacks = async () => {
    try {
      await fetch('/api/v1/simulation/clear_attacks', { method: 'POST' });
      fetchGridData();
    } catch (err) {
      console.warn(err);
    }
  };

  const handleToggleAutoSim = async () => {
    const nextState = !isAutoSim;
    setIsAutoSim(nextState);
    const endpoint = nextState ? '/api/v1/simulation/start_auto' : '/api/v1/simulation/stop_auto';
    try {
      await fetch(endpoint, { method: 'POST' });
    } catch (err) {
      console.warn(err);
    }
  };

  const handleInspectBundle = (bundleId) => {
    fetchBundleDetails(bundleId);
    setActiveTab('forensics');
  };

  const activeAlertCount = alerts.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userRole={userRole}
        setUserRole={setUserRole}
        isAutoSim={isAutoSim}
        onToggleAutoSim={handleToggleAutoSim}
        alertCount={activeAlertCount}
      />

      <main className="page-container">
        {activeTab === 'home' && (
          <HomePage
            topology={topology}
            alerts={alerts}
            bundles={bundles}
            isAutoSim={isAutoSim}
            onToggleAutoSim={handleToggleAutoSim}
            onStepSim={handleStepSim}
            onNavigate={setActiveTab}
            userRole={userRole}
            setUserRole={setUserRole}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage
            topology={topology}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            nodeWindow={nodeWindow}
            alerts={alerts}
            onTriageAlert={handleTriageAlert}
            onInspectBundle={handleInspectBundle}
            onIsolateNode={handleIsolateNode}
            onReconnectNode={handleReconnectNode}
            userRole={userRole}
            bundles={bundles}
            isAutoSim={isAutoSim}
            onToggleAutoSim={handleToggleAutoSim}
            onStepSim={handleStepSim}
          />
        )}

        {activeTab === 'forensics' && (
          <ForensicsPage
            bundles={bundles}
            selectedBundle={selectedBundle}
            onSelectBundle={fetchBundleDetails}
            onRefreshBundles={fetchGridData}
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationPage
            topology={topology}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            onStep={handleStepSim}
            onInject={handleInjectAttack}
            onClear={handleClearAttacks}
            isAutoSim={isAutoSim}
            onToggleAutoSim={handleToggleAutoSim}
            onIsolateNode={handleIsolateNode}
            onReconnectNode={handleReconnectNode}
            userRole={userRole}
          />
        )}
      </main>
    </div>
  );
}
