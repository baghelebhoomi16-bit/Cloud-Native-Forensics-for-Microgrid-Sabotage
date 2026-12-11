import React, { useState } from 'react';
import { Activity } from 'lucide-react';

export default function TelemetryCharts({ nodeWindow, selectedNode }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const records = (nodeWindow || []).map((w) => w.record || w);

  if (records.length === 0) {
    return (
      <section className="editorial-card" style={{ padding: '3rem 1.75rem', textAlign: 'center' }}>
        <Activity size={28} color="var(--charcoal-400)" style={{ margin: '0 auto 0.85rem' }} />
        <h3 className="font-display" style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>
          Awaiting Telemetry Stream
        </h3>
        <p style={{ fontSize: '0.875rem', color: 'var(--charcoal-500)' }}>
          No rolling frames buffered for <span className="font-mono">{selectedNode}</span> yet.
          Trigger a simulation step or start the live stream.
        </p>
      </section>
    );
  }

  const latest = records[records.length - 1];

  const renderWaveform = (data, minVal, maxVal, nominalMin, nominalMax, isAlertState, unit) => {
    if (data.length < 2) {
      return (
        <p className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)', padding: '1.25rem 0' }}>
          Collecting frames ({data.length}/2)...
        </p>
      );
    }

    const width = 340;
    const height = 96;
    const padX = 8;
    const padY = 10;
    const span = Math.max(0.001, maxVal - minVal);
    const strokeColor = isAlertState ? '#B91C1C' : '#166534';

    const coords = data.map((val, idx) => {
      const x = padX + (idx / (data.length - 1)) * (width - 2 * padX);
      const clamped = Math.max(minVal, Math.min(maxVal, val));
      const y = height - padY - ((clamped - minVal) / span) * (height - 2 * padY);
      return { x, y, val };
    });

    const points = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const nomY1 = height - padY - ((nominalMin - minVal) / span) * (height - 2 * padY);
    const nomY2 = height - padY - ((nominalMax - minVal) / span) * (height - 2 * padY);
    const lastPt = coords[coords.length - 1];

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: '92px', overflow: 'visible', display: 'block' }}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <rect
          x={padX}
          y={Math.min(nomY1, nomY2)}
          width={width - 2 * padX}
          height={Math.max(2, Math.abs(nomY1 - nomY2))}
          fill="rgba(22, 101, 52, 0.08)"
          stroke="rgba(22, 101, 52, 0.3)"
          strokeDasharray="3 3"
        />

        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />

        {coords.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={hoveredIdx === idx ? 4 : 6}
            fill={hoveredIdx === idx ? strokeColor : 'transparent'}
            style={{ cursor: 'crosshair' }}
            onMouseEnter={() => setHoveredIdx(idx)}
          />
        ))}

        <circle cx={lastPt.x} cy={lastPt.y} r="3.5" fill={strokeColor} />

        {hoveredIdx !== null && coords[hoveredIdx] && (
          <text
            x={Math.min(width - 65, Math.max(8, coords[hoveredIdx].x - 20))}
            y={12}
            fill="var(--charcoal-950)"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            {coords[hoveredIdx].val.toFixed(3)} {unit}
          </text>
        )}
      </svg>
    );
  };

  const vData = records.map((r) => r.voltage_pu || 1.0);
  const fData = records.map((r) => r.frequency_hz || 60.0);
  const pData = records.map((r) => r.active_power_kw || 0.0);
  const pfData = records.map((r) => r.power_factor || 1.0);

  const vOutOfBand = latest.voltage_pu < 0.95 || latest.voltage_pu > 1.05;
  const fOutOfBand = latest.frequency_hz < 59.5 || latest.frequency_hz > 60.5;
  const pfOutOfBand = latest.power_factor < 0.9;

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.85rem)' }}>
      <div className="section-header">
        <div>
          <span className="section-kicker">Snapshotless Rolling Buffer</span>
          <h2 className="font-display" style={{ fontSize: '1.35rem' }}>
            Live Waveforms: <span className="font-mono" style={{ fontSize: '1.1rem', color: 'var(--crimson)' }}>{selectedNode}</span>
          </h2>
        </div>
        <div className="font-mono tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--charcoal-700)' }}>
          <span>{records.length} frames</span>
          <span style={{ margin: '0 0.5rem', color: 'var(--rule-strong)' }}>|</span>
          <span>Step {latest?.step ?? '--'}</span>
        </div>
      </div>

      <div className="grid-waveforms">
        {/* Voltage */}
        <div
          style={{
            padding: '1.2rem',
            backgroundColor: 'var(--paper-base)',
            border: `1px solid ${vOutOfBand ? 'var(--crimson)' : 'var(--rule-hairline)'}`,
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>Voltage Magnitude</span>
            <span className="status-pill status-charcoal font-mono">ANSI C84.1</span>
          </div>
          <div className="tabular-nums" style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.65rem' }}>
            <span className="font-display" style={{ fontSize: '1.55rem', color: vOutOfBand ? 'var(--crimson)' : 'var(--charcoal-950)' }}>
              {latest.voltage_pu?.toFixed(4)}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>p.u.</span>
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
              ({latest.voltage_kv} kV)
            </span>
          </div>
          {renderWaveform(vData, 0.88, 1.12, 0.95, 1.05, vOutOfBand, 'pu')}
          <div className="font-mono tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6875rem', color: 'var(--charcoal-500)', marginTop: '0.5rem' }}>
            <span>0.95 pu</span>
            <span style={{ color: 'var(--forest)' }}>Range A</span>
            <span>1.05 pu</span>
          </div>
        </div>

        {/* Frequency */}
        <div
          style={{
            padding: '1.2rem',
            backgroundColor: 'var(--paper-base)',
            border: `1px solid ${fOutOfBand ? 'var(--crimson)' : 'var(--rule-hairline)'}`,
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>Grid Frequency</span>
            <span className="status-pill status-charcoal font-mono">IEEE 1547</span>
          </div>
          <div className="tabular-nums" style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.65rem' }}>
            <span className="font-display" style={{ fontSize: '1.55rem', color: fOutOfBand ? 'var(--crimson)' : 'var(--charcoal-950)' }}>
              {latest.frequency_hz?.toFixed(3)}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>Hz</span>
          </div>
          {renderWaveform(fData, 59.2, 60.8, 59.5, 60.5, fOutOfBand, 'Hz')}
          <div className="font-mono tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6875rem', color: 'var(--charcoal-500)', marginTop: '0.5rem' }}>
            <span>59.5 Hz</span>
            <span style={{ color: 'var(--forest)' }}>Nominal 60 Hz</span>
            <span>60.5 Hz</span>
          </div>
        </div>

        {/* Active Power */}
        <div
          style={{
            padding: '1.2rem',
            backgroundColor: 'var(--paper-base)',
            border: '1px solid var(--rule-hairline)',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>Active &amp; Reactive Power</span>
            <span className="status-pill status-charcoal font-mono">DER Output</span>
          </div>
          <div className="tabular-nums" style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.65rem' }}>
            <span className="font-display" style={{ fontSize: '1.55rem', color: 'var(--charcoal-950)' }}>
              {latest.active_power_kw?.toFixed(1)}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>kW</span>
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
              ({latest.reactive_power_kvar} kVAR)
            </span>
          </div>
          {renderWaveform(pData, Math.min(...pData) * 0.9, Math.max(...pData) * 1.1 + 10, 0, 500, false, 'kW')}
          <div className="font-mono tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6875rem', color: 'var(--charcoal-500)', marginTop: '0.5rem' }}>
            <span>S: {latest.apparent_power_kva} kVA</span>
            <span>I: {latest.current_a} A</span>
          </div>
        </div>

        {/* Power Factor */}
        <div
          style={{
            padding: '1.2rem',
            backgroundColor: 'var(--paper-base)',
            border: `1px solid ${pfOutOfBand ? 'var(--crimson)' : 'var(--rule-hairline)'}`,
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--charcoal-700)' }}>Power Factor</span>
            <span className="status-pill status-charcoal font-mono">Efficiency</span>
          </div>
          <div className="tabular-nums" style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.65rem' }}>
            <span className="font-display" style={{ fontSize: '1.55rem', color: pfOutOfBand ? 'var(--crimson)' : 'var(--charcoal-950)' }}>
              {latest.power_factor?.toFixed(3)}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--charcoal-500)' }}>cos(φ)</span>
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--charcoal-500)' }}>
              ({latest.phase_angle_deg}°)
            </span>
          </div>
          {renderWaveform(pfData, 0.5, 1.05, 0.9, 1.0, pfOutOfBand, '')}
          <div className="font-mono tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6875rem', color: 'var(--charcoal-500)', marginTop: '0.5rem' }}>
            <span>Lagging</span>
            <span style={{ color: 'var(--forest)' }}>Target &gt; 0.95</span>
            <span>Unity</span>
          </div>
        </div>
      </div>
    </section>
  );
}
