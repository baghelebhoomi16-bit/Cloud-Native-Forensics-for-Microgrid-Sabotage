import React, { useState } from 'react';
import { Flame, ShieldOff, Play, RefreshCw, AlertOctagon, Zap } from 'lucide-react';

export default function AttackSimulatorPanel({ onStep, onInject, onClear, isAutoSim, onToggleAutoSim }) {
  const [attackType, setAttackType] = useState('CONSTANT_BIAS');
  const [targetNode, setTargetNode] = useState('node_3');
  const [magnitude, setMagnitude] = useState(0.025);
  const [duration, setDuration] = useState(30);
  const [lastInjected, setLastInjected] = useState(null);

  const handleInject = async () => {
    const res = await onInject({
      attack_type: attackType,
      target_node: targetNode,
      magnitude: parseFloat(magnitude),
      duration_steps: parseInt(duration)
    });
    setLastInjected(res);
  };

  const attackDescriptions = {
    'CONSTANT_BIAS': 'Subtle +0.025 pu spatial voltage bias on single bus. Tested in Phase 0 holdout. Stays inside ANSI Range A (0.95–1.05 pu), forcing multivariate spatial anomaly detection.',
    'RAMP_SUBTHRESHOLD': 'Creeping voltage drift (+0.0015 pu/step) that evades instantaneous point thresholds but skews downstream voltage regulation.',
    'POWER_SCALING': 'Scales active power up by factor and compresses reactive power, spoofing inverter dispatch.',
    'EPHEMERAL_PULSE': 'Transient 2-3 step high-frequency pulse burst that vanishes before traditional snapshot intervals.',
    'OUT_OF_BAND': 'Severe voltage (<0.88 pu) or frequency (>60.8 Hz) injection designed to trigger deterministic fast-path physical rules.'
  };

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <div>
          <h3 className="font-semibold text-sm text-slate-100 flex items-center gap-2">
            <Flame className="w-4 h-4 text-red-400" />
            FDIA & Ephemeral Sabotage Injection Studio
          </h3>
          <p className="text-xs text-slate-400">Trigger defensible microgrid sabotage vectors and observe real-time attribution</p>
        </div>
        
        {/* Step Controls */}
        <div className="flex items-center gap-2">
          <button onClick={onStep} className="btn btn-ghost py-1 px-3 text-xs">
            <Play className="w-3.5 h-3.5 text-cyan-400" />
            Step 1 Frame
          </button>
          <button onClick={onClear} className="btn btn-ghost py-1 px-3 text-xs text-amber-300">
            <ShieldOff className="w-3.5 h-3.5" />
            Clear Attacks
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Configuration Column */}
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Select Sabotage Vector:</label>
            <select
              value={attackType}
              onChange={(e) => setAttackType(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-xs rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-red-500 font-mono"
            >
              <option value="CONSTANT_BIAS">Subtle Constant Voltage Bias (+0.025 pu)</option>
              <option value="RAMP_SUBTHRESHOLD">Sub-Threshold Creeping Voltage Ramp</option>
              <option value="POWER_SCALING">Smart Inverter Power Scaling (P/Q Spoofing)</option>
              <option value="EPHEMERAL_PULSE">Ephemeral Transient Pulse Burst</option>
              <option value="OUT_OF_BAND">Out-of-Band Severe Trip (ANSI/IEEE)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">Target Bus Node:</label>
              <select
                value={targetNode}
                onChange={(e) => setTargetNode(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-xs rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-red-500 font-mono"
              >
                {[...Array(14)].map((_, i) => (
                  <option key={i} value={`node_${i + 1}`}>
                    Node {i + 1} (Bus {i + 1}) {i === 1 || i === 2 || i === 5 || i === 7 ? '- PV' : i === 3 ? '- BESS' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">Duration (Steps):</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-xs rounded-lg p-2 text-slate-200 focus:outline-none focus:border-red-500 font-mono"
                min="5"
                max="200"
              />
            </div>
          </div>

          <button
            onClick={handleInject}
            className="w-full btn btn-danger py-2 text-xs font-semibold"
          >
            <Flame className="w-4 h-4" />
            Inject Sabotage Into Telemetry Stream
          </button>
        </div>

        {/* Attack Description & Status Column */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-cyan-400 block mb-1">Vector Characteristics:</span>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              {attackDescriptions[attackType]}
            </p>
          </div>

          {lastInjected && (
            <div className="p-3 bg-red-950/30 border border-red-500/40 rounded-lg text-xs font-mono">
              <div className="flex items-center gap-1.5 text-red-300 font-semibold mb-1">
                <AlertOctagon className="w-3.5 h-3.5" />
                Active Attack Injected:
              </div>
              <p className="text-slate-400">ID: {lastInjected.attack_id}</p>
              <p className="text-slate-400">Target: {lastInjected.target_node} | Type: {lastInjected.attack_type}</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
