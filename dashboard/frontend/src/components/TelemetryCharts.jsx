import React from 'react';
import { Activity, Gauge, Zap, Compass } from 'lucide-react';

export default function TelemetryCharts({ nodeWindow, selectedNode }) {
  const records = (nodeWindow || []).map(w => w.record || w);

  if (records.length === 0) {
    return (
      <div className="glass-panel p-6 text-center text-slate-500">
        <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Awaiting telemetry stream for {selectedNode}...</p>
      </div>
    );
  }

  const latest = records[records.length - 1];

  // Helper to render responsive mini SVG line charts
  const renderSparkline = (data, minVal, maxVal, nominalMin, nominalMax, strokeColor) => {
    if (data.length < 2) return null;
    const width = 360;
    const height = 90;
    const pad = 10;

    const span = Math.max(0.001, maxVal - minVal);
    const points = data.map((val, idx) => {
      const x = pad + (idx / (data.length - 1)) * (width - 2 * pad);
      const y = height - pad - ((val - minVal) / span) * (height - 2 * pad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    const nomY1 = height - pad - ((nominalMin - minVal) / span) * (height - 2 * pad);
    const nomY2 = height - pad - ((nominalMax - minVal) / span) * (height - 2 * pad);

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible">
        {/* Nominal Tolerance Band */}
        <rect
          x={pad}
          y={Math.min(nomY1, nomY2)}
          width={width - 2 * pad}
          height={Math.max(2, Math.abs(nomY1 - nomY2))}
          fill="rgba(16, 185, 129, 0.08)"
          stroke="rgba(16, 185, 129, 0.25)"
          strokeDasharray="2 2"
        />
        {/* Polyline */}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {/* Latest Point Pulsing Dot */}
        {points.length > 0 && (
          <circle
            cx={points.split(' ').slice(-1)[0].split(',')[0]}
            cy={points.split(' ').slice(-1)[0].split(',')[1]}
            r="4"
            fill={strokeColor}
            className="animate-ping"
          />
        )}
      </svg>
    );
  };

  const vData = records.map(r => r.voltage_pu || 1.0);
  const fData = records.map(r => r.frequency_hz || 60.0);
  const pData = records.map(r => r.active_power_kw || 0.0);
  const pfData = records.map(r => r.power_factor || 1.0);

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <div>
          <h3 className="font-semibold text-sm text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            Live Rolling Waveforms: <span className="text-cyan-400 font-mono">{selectedNode}</span>
          </h3>
          <p className="text-xs text-slate-400">Snapshotless rolling buffer ({records.length} recent frames)</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="text-slate-400">Step:</span>
          <span className="text-cyan-400 font-bold">{latest?.step ?? '--'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Voltage Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400 font-medium">Voltage Magnitude</span>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">ANSI C84.1</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className={`text-xl font-bold font-mono ${latest.voltage_pu < 0.95 || latest.voltage_pu > 1.05 ? 'text-amber-400' : 'text-slate-100'}`}>
              {latest.voltage_pu?.toFixed(4)}
            </span>
            <span className="text-xs text-slate-400">p.u.</span>
            <span className="text-xs text-slate-500 font-mono">({latest.voltage_kv} kV)</span>
          </div>
          {renderSparkline(vData, 0.88, 1.12, 0.95, 1.05, '#06b6d4')}
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>0.95 pu</span>
            <span className="text-emerald-400/80">Range A</span>
            <span>1.05 pu</span>
          </div>
        </div>

        {/* Frequency Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400 font-medium">Grid Frequency</span>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">IEEE 1547</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className={`text-xl font-bold font-mono ${latest.frequency_hz < 59.5 || latest.frequency_hz > 60.5 ? 'text-red-400' : 'text-slate-100'}`}>
              {latest.frequency_hz?.toFixed(3)}
            </span>
            <span className="text-xs text-slate-400">Hz</span>
          </div>
          {renderSparkline(fData, 59.2, 60.8, 59.5, 60.5, '#10b981')}
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>59.5 Hz</span>
            <span className="text-emerald-400/80">Nominal 60 Hz</span>
            <span>60.5 Hz</span>
          </div>
        </div>

        {/* Active Power Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400 font-medium">Active & Reactive Power</span>
            <span className="text-[10px] text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded">DER Output</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-xl font-bold font-mono text-slate-100">
              {latest.active_power_kw?.toFixed(1)}
            </span>
            <span className="text-xs text-slate-400">kW</span>
            <span className="text-xs text-slate-500 font-mono">({latest.reactive_power_kvar} kVAR)</span>
          </div>
          {renderSparkline(pData, Math.min(...pData) * 0.9, Math.max(...pData) * 1.1 + 10, 0, 500, '#f59e0b')}
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>S: {latest.apparent_power_kva} kVA</span>
            <span>I: {latest.current_a} A</span>
          </div>
        </div>

        {/* Power Factor Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400 font-medium">Power Factor</span>
            <span className="text-[10px] text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded">Efficiency</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-xl font-bold font-mono text-slate-100">
              {latest.power_factor?.toFixed(3)}
            </span>
            <span className="text-xs text-slate-400">cos(φ)</span>
            <span className="text-xs text-slate-500 font-mono">({latest.phase_angle_deg}°)</span>
          </div>
          {renderSparkline(pfData, 0.5, 1.05, 0.90, 1.0, '#a855f7')}
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>Lagging</span>
            <span className="text-purple-400/80">PF Target &gt; 0.95</span>
            <span>Unity</span>
          </div>
        </div>

      </div>
    </div>
  );
}
