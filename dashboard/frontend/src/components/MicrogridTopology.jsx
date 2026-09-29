import React from 'react';
import { Sun, Battery, Zap, AlertCircle, ShieldAlert, CheckCircle, Ban } from 'lucide-react';

export default function MicrogridTopology({ topology, selectedNode, onSelectNode, onIsolateNode, onReconnectNode, userRole }) {
  const buses = topology?.buses || [];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ISOLATED':
        return <span className="badge bg-purple-500/20 text-purple-300 border border-purple-500/40"><Ban className="w-3 h-3"/> Isolated</span>;
      case 'SABOTAGED':
        return <span className="badge badge-critical animate-pulse"><ShieldAlert className="w-3 h-3"/> Sabotaged</span>;
      case 'ALERT':
        return <span className="badge badge-warning"><AlertCircle className="w-3 h-3"/> Alert</span>;
      default:
        return <span className="badge badge-nominal"><CheckCircle className="w-3 h-3"/> Nominal</span>;
    }
  };

  const getDeviceIcon = (type) => {
    switch (type) {
      case 'PV_INVERTER':
        return <Sun className="w-4 h-4 text-amber-400" />;
      case 'BESS':
        return <Battery className="w-4 h-4 text-emerald-400" />;
      case 'SLACK_GRID_INTERTIE':
        return <Zap className="w-4 h-4 text-cyan-400" />;
      default:
        return <div className="w-2.5 h-2.5 rounded-full bg-slate-500" />;
    }
  };

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-base text-slate-100 flex items-center gap-2">
            IEEE 14-Bus Microgrid Topology & DER Matrix
          </h2>
          <p className="text-xs text-slate-400">Click any bus node to inspect real-time state or trigger isolation</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5"><Sun className="w-3.5 h-3.5 text-amber-400"/> Solar PV</span>
          <span className="flex items-center gap-1.5"><Battery className="w-3.5 h-3.5 text-emerald-400"/> BESS</span>
          <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-cyan-400"/> Grid Intertie</span>
        </div>
      </div>

      {/* Grid Node Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {buses.map((bus) => {
          const isSelected = selectedNode === bus.node_id;
          const isCompromised = bus.status === 'SABOTAGED' || bus.status === 'ALERT';
          const isIsolated = bus.status === 'ISOLATED';

          return (
            <div
              key={bus.bus_id}
              onClick={() => onSelectNode(bus.node_id)}
              className={`p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'border-cyan-400 bg-cyan-950/30 shadow-lg shadow-cyan-950/50'
                  : isCompromised
                  ? 'border-red-500/60 bg-red-950/20'
                  : isIsolated
                  ? 'border-purple-500/50 bg-purple-950/20 opacity-80'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  {getDeviceIcon(bus.type)}
                  <span className="font-semibold text-sm text-slate-200">{bus.name}</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">{bus.vn_kv}kV</span>
              </div>

              {/* Status Badge */}
              <div className="mb-2">
                {getStatusBadge(bus.status)}
              </div>

              {/* Real-time telemetry summary */}
              {bus.latest ? (
                <div className="space-y-1 font-mono text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500">V:</span>
                    <span className={bus.latest.voltage_pu < 0.95 || bus.latest.voltage_pu > 1.05 ? 'text-amber-400 font-bold' : ''}>
                      {bus.latest.voltage_pu.toFixed(3)} pu
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">f:</span>
                    <span>{bus.latest.frequency_hz.toFixed(2)} Hz</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">P:</span>
                    <span>{bus.latest.active_power_kw.toFixed(0)} kW</span>
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 italic">No telemetry</p>
              )}

              {/* Action Buttons for Operator */}
              {isSelected && userRole !== 'auditor' && (
                <div className="mt-3 pt-2 border-t border-slate-800/80">
                  {isIsolated ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); onReconnectNode(bus.node_id); }}
                      className="w-full btn py-1 text-[10px] btn-primary"
                    >
                      Reconnect
                    </button>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); onIsolateNode(bus.node_id); }}
                      className="w-full btn py-1 text-[10px] btn-danger"
                    >
                      Isolate Feeder
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
