import React from 'react';
import { Shield, Activity, HardDrive, Terminal, UserCheck, AlertTriangle } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, userRole, setUserRole, isAutoSim, onToggleAutoSim }) {
  return (
    <nav className="glass-panel sticky top-0 z-50 px-6 py-3.5 mb-6 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Shield className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-wider text-slate-100">AEGIS<span className="text-cyan-400">GRID</span></span>
              <span className="badge badge-cyan text-[10px] py-0.5">FORENSICS v1.0</span>
            </div>
            <p className="text-xs text-slate-400">Snapshotless Microgrid FDIA Forensics & Tamper-Evident Chain</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 bg-slate-900/60 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`btn py-1.5 px-3 text-xs ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-ghost'}`}
          >
            <Activity className="w-4 h-4" />
            SOC Live Stream
          </button>

          <button
            onClick={() => setActiveTab('forensics')}
            className={`btn py-1.5 px-3 text-xs ${activeTab === 'forensics' ? 'btn-primary' : 'btn-ghost'}`}
          >
            <HardDrive className="w-4 h-4" />
            Evidence Vault & Merkle
          </button>

          <button
            onClick={() => setActiveTab('simulation')}
            className={`btn py-1.5 px-3 text-xs ${activeTab === 'simulation' ? 'btn-danger' : 'btn-ghost'}`}
          >
            <Terminal className="w-4 h-4" />
            Attack Studio
          </button>
        </div>

        {/* Live Controls & Role Switcher */}
        <div className="flex items-center gap-4">
          {/* Auto Simulation Trigger */}
          <button
            onClick={onToggleAutoSim}
            className={`btn py-1.5 px-3 text-xs ${isAutoSim ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'btn-ghost'}`}
          >
            <div className={`pulse-dot ${isAutoSim ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {isAutoSim ? 'Auto Sim (1s)' : 'Sim Paused'}
          </button>

          {/* Role Switcher */}
          <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
            <UserCheck className="w-4 h-4 text-slate-400" />
            <select
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="operator">Role: SOC Operator</option>
              <option value="auditor">Role: Forensic Auditor</option>
              <option value="admin">Role: System Admin</option>
            </select>
          </div>
        </div>

      </div>
    </nav>
  );
}
