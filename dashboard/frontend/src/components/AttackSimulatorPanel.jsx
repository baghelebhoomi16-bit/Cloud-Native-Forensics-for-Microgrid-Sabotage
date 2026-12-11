import React, { useState } from 'react';
import { Flame, ShieldOff, Play, AlertOctagon } from 'lucide-react';

const ATTACK_VECTORS = [
  {
    id: 'CONSTANT_BIAS',
    label: 'Constant Voltage Bias',
    defaultMag: 0.025,
    description:
      'Injects a subtle +0.025 pu spatial voltage bias on a single bus while staying inside ANSI Range A (0.95–1.05 pu), testing multivariate spatial anomaly detection.',
  },
  {
    id: 'RAMP_SUBTHRESHOLD',
    label: 'Sub-Threshold Voltage Ramp',
    defaultMag: 0.015,
    description:
      'Applies a creeping voltage drift (+0.0015 pu/step) that evades instantaneous point thresholds while skewing downstream voltage regulation.',
  },
  {
    id: 'POWER_SCALING',
    label: 'Inverter Power Scaling (P/Q)',
    defaultMag: 1.35,
    description:
      'Scales active power output up and compresses reactive power, spoofing smart inverter dispatch.',
  },
  {
    id: 'EPHEMERAL_PULSE',
    label: 'Ephemeral Transient Pulse',
    defaultMag: 0.08,
    description:
      'Generates a transient 2–3 step high-frequency pulse burst that vanishes between traditional SCADA snapshot intervals.',
  },
  {
    id: 'OUT_OF_BAND',
    label: 'Out-of-Band Severe Trip',
    defaultMag: 0.15,
    description:
      'Injects severe voltage (<0.88 pu) or frequency (>60.8 Hz) excursions to trigger deterministic fast-path physical rules.',
  },
];

const QUICK_NODES = [
  { id: 'node_2', label: 'Node 2 · PV' },
  { id: 'node_3', label: 'Node 3 · PV' },
  { id: 'node_4', label: 'Node 4 · BESS' },
  { id: 'node_6', label: 'Node 6 · PV' },
  { id: 'node_8', label: 'Node 8 · PV' },
];

export default function AttackSimulatorPanel({ onStep, onInject, onClear }) {
  const [attackType, setAttackType] = useState('CONSTANT_BIAS');
  const [targetNode, setTargetNode] = useState('node_3');
  const [magnitude, setMagnitude] = useState(0.025);
  const [duration, setDuration] = useState(30);
  const [lastInjected, setLastInjected] = useState(null);

  const selectedVector = ATTACK_VECTORS.find((v) => v.id === attackType) || ATTACK_VECTORS[0];

  const handleVectorChange = (nextId) => {
    setAttackType(nextId);
    const vec = ATTACK_VECTORS.find((v) => v.id === nextId);
    if (vec) setMagnitude(vec.defaultMag);
  };

  const handleInject = async () => {
    const res = await onInject({
      attack_type: attackType,
      target_node: targetNode,
      magnitude: parseFloat(magnitude),
      duration_steps: parseInt(duration, 10),
    });
    if (res) setLastInjected(res);
  };

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 2rem)' }}>
      <div className="section-header">
        <div>
          <span className="section-kicker">Adversarial Testing</span>
          <h2 className="font-display" style={{ fontSize: '1.45rem' }}>
            FDIA &amp; Ephemeral Sabotage Injection Studio
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          <button type="button" onClick={onStep} className="btn btn-sm btn-forest">
            <Play size={14} aria-hidden="true" />
            <span>Step 1 Frame</span>
          </button>
          <button type="button" onClick={onClear} className="btn btn-sm btn-charcoal">
            <ShieldOff size={14} aria-hidden="true" />
            <span>Clear Attacks</span>
          </button>
        </div>
      </div>

      {/* 3-Step Spatial Flow */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
          gap: '1.5rem',
          alignItems: 'stretch',
        }}
      >
        {/* STEP 1: Select Target Bus / Sensor */}
        <div
          style={{
            backgroundColor: 'var(--paper-base)',
            border: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-sm)',
            padding: '1.35rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.1rem',
          }}
        >
          <div style={{ borderBottom: '1px solid var(--rule-hairline)', paddingBottom: '0.65rem' }}>
            <span className="section-kicker">Step 01</span>
            <h3 className="font-display" style={{ fontSize: '1.15rem' }}>
              Select Target Bus / Sensor
            </h3>
          </div>

          <div>
            <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)', marginBottom: '0.5rem' }}>
              Key DER Quick-Select
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {QUICK_NODES.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setTargetNode(n.id)}
                  className={`btn btn-sm ${targetNode === n.id ? 'btn-crimson is-active' : 'btn-charcoal'}`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="target-node-select"
              style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)', marginBottom: '0.45rem' }}
            >
              All 14 IEEE Microgrid Buses
            </label>
            <select
              id="target-node-select"
              value={targetNode}
              onChange={(e) => setTargetNode(e.target.value)}
              className="editorial-select font-mono"
            >
              {[...Array(14)].map((_, i) => (
                <option key={i} value={`node_${i + 1}`}>
                  Node {i + 1} (Bus {i + 1}) {i === 1 || i === 2 || i === 5 || i === 7 ? '· PV' : i === 3 ? '· BESS' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* STEP 2: Configure Attack Vector & Parameters */}
        <div
          style={{
            backgroundColor: 'var(--paper-base)',
            border: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-sm)',
            padding: '1.35rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          <div style={{ borderBottom: '1px solid var(--rule-hairline)', paddingBottom: '0.65rem' }}>
            <span className="section-kicker">Step 02</span>
            <h3 className="font-display" style={{ fontSize: '1.15rem' }}>
              Configure Vector &amp; Parameters
            </h3>
          </div>

          <div>
            <label
              htmlFor="attack-type-select"
              style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)', marginBottom: '0.45rem' }}
            >
              Sabotage Vector
            </label>
            <select
              id="attack-type-select"
              value={attackType}
              onChange={(e) => handleVectorChange(e.target.value)}
              className="editorial-select font-mono"
            >
              {ATTACK_VECTORS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {/* Magnitude Slider + Input */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label htmlFor="magnitude-input" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>
                Perturbation Magnitude
              </label>
              <span className="font-mono tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--crimson)' }}>
                {magnitude}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '0.75rem', alignItems: 'center' }}>
              <input
                type="range"
                min="0.005"
                max="1.5"
                step="0.005"
                value={magnitude}
                onChange={(e) => setMagnitude(e.target.value)}
                aria-label="Perturbation magnitude slider"
                className="editorial-range"
              />
              <input
                id="magnitude-input"
                type="number"
                step="0.005"
                value={magnitude}
                onChange={(e) => setMagnitude(e.target.value)}
                className="editorial-input font-mono tabular-nums"
                style={{ minHeight: '36px' }}
              />
            </div>
          </div>

          {/* Duration Slider + Input */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label htmlFor="duration-input" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>
                Duration (Simulation Steps)
              </label>
              <span className="font-mono tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-950)' }}>
                {duration} steps
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '0.75rem', alignItems: 'center' }}>
              <input
                type="range"
                min="5"
                max="200"
                step="5"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                aria-label="Duration steps slider"
                className="editorial-range"
              />
              <input
                id="duration-input"
                type="number"
                min="5"
                max="200"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="editorial-input font-mono tabular-nums"
                style={{ minHeight: '36px' }}
              />
            </div>
          </div>
        </div>

        {/* STEP 3: Preview & Inject */}
        <div
          style={{
            backgroundColor: 'var(--paper-base)',
            border: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-sm)',
            padding: '1.35rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '1.15rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ borderBottom: '1px solid var(--rule-hairline)', paddingBottom: '0.65rem' }}>
              <span className="section-kicker">Step 03</span>
              <h3 className="font-display" style={{ fontSize: '1.15rem' }}>
                Preview &amp; Inject
              </h3>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--charcoal-700)', lineHeight: 1.6 }}>
              {selectedVector.description}
            </p>

            <div
              className="font-mono tabular-nums"
              style={{
                padding: '0.75rem 0.9rem',
                backgroundColor: 'var(--paper-card)',
                border: '1px solid var(--rule-hairline)',
                borderRadius: 'var(--radius-xs)',
                fontSize: '0.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--charcoal-500)' }}>Target:</span>
                <strong>{targetNode}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--charcoal-500)' }}>Vector:</span>
                <strong>{attackType}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--charcoal-500)' }}>Window:</span>
                <strong>{magnitude} × {duration} steps</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button type="button" onClick={handleInject} className="btn btn-crimson" style={{ width: '100%' }}>
              <Flame size={16} aria-hidden="true" />
              <span>Inject Sabotage Into Stream</span>
            </button>

            {lastInjected && (
              <div
                className="font-mono"
                style={{
                  padding: '0.8rem 0.9rem',
                  backgroundColor: 'var(--crimson-tint)',
                  border: '1px solid var(--crimson)',
                  borderRadius: 'var(--radius-xs)',
                  fontSize: '0.74rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--crimson-deep)', fontWeight: 700, marginBottom: '0.25rem' }}>
                  <AlertOctagon size={14} aria-hidden="true" />
                  <span>Attack Injected</span>
                </div>
                <p style={{ color: 'var(--charcoal-900)' }}>
                  {lastInjected.target_node} · {lastInjected.attack_type}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
