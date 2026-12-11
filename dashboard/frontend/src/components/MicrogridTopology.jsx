import React, { useState, useMemo } from 'react';
import {
  Sun,
  Battery,
  Zap,
  AlertCircle,
  ShieldAlert,
  CheckCircle,
  Ban,
  Search,
  LayoutGrid,
  Network,
} from 'lucide-react';

const BUS_COORDS = [
  { x: 70, y: 75 },
  { x: 185, y: 65 },
  { x: 310, y: 65 },
  { x: 245, y: 145 },
  { x: 130, y: 145 },
  { x: 130, y: 225 },
  { x: 350, y: 145 },
  { x: 455, y: 145 },
  { x: 350, y: 225 },
  { x: 455, y: 225 },
  { x: 245, y: 225 },
  { x: 70, y: 285 },
  { x: 195, y: 285 },
  { x: 350, y: 285 },
];

const SCHEMATIC_EDGES = [
  [0, 1], [0, 4], [1, 2], [1, 3], [1, 4],
  [2, 3], [3, 4], [3, 6], [3, 8], [4, 5],
  [5, 10], [5, 11], [5, 12], [6, 7], [6, 8],
  [8, 9], [8, 13], [9, 10], [11, 12], [12, 13],
];

export default function MicrogridTopology({
  topology,
  selectedNode,
  onSelectNode,
  onIsolateNode,
  onReconnectNode,
  userRole,
}) {
  const [viewMode, setViewMode] = useState('matrix');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const buses = topology?.buses || [];

  const filteredBuses = useMemo(() => {
    return buses.filter((bus) => {
      const matchesStatus = statusFilter === 'ALL' || bus.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        bus.name?.toLowerCase().includes(q) ||
        bus.node_id?.toLowerCase().includes(q) ||
        bus.type?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [buses, statusFilter, searchQuery]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ISOLATED':
        return (
          <span className="status-pill status-isolated">
            <Ban size={11} aria-hidden="true" />
            Isolated
          </span>
        );
      case 'SABOTAGED':
        return (
          <span className="status-pill status-sabotaged">
            <ShieldAlert size={11} aria-hidden="true" />
            Sabotaged
          </span>
        );
      case 'ALERT':
        return (
          <span className="status-pill status-alert">
            <AlertCircle size={11} aria-hidden="true" />
            Alert
          </span>
        );
      default:
        return (
          <span className="status-pill status-nominal">
            <CheckCircle size={11} aria-hidden="true" />
            Nominal
          </span>
        );
    }
  };

  const getDeviceIcon = (type) => {
    switch (type) {
      case 'PV_INVERTER':
        return <Sun size={15} color="var(--crimson)" aria-hidden="true" />;
      case 'BESS':
        return <Battery size={15} color="var(--forest)" aria-hidden="true" />;
      case 'SLACK_GRID_INTERTIE':
        return <Zap size={15} color="var(--charcoal-950)" aria-hidden="true" />;
      default:
        return (
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: 'var(--charcoal-400)',
              display: 'inline-block',
            }}
          />
        );
    }
  };

  const selectedBusObj = buses.find((b) => b.node_id === selectedNode);

  return (
    <section className="editorial-card" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.85rem)' }}>
      {/* Header */}
      <div className="section-header">
        <div>
          <span className="section-kicker">Grid Topology &amp; DER Matrix</span>
          <h2 className="font-display" style={{ fontSize: '1.4rem' }}>
            IEEE 14-Bus Distribution Network
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`btn btn-sm ${viewMode === 'matrix' ? 'btn-charcoal is-active' : 'btn-charcoal'}`}
          >
            <LayoutGrid size={14} aria-hidden="true" />
            <span>Matrix</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('schematic')}
            className={`btn btn-sm ${viewMode === 'schematic' ? 'btn-forest is-active' : 'btn-charcoal'}`}
          >
            <Network size={14} aria-hidden="true" />
            <span>Schematic</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {['ALL', 'NOMINAL', 'ALERT', 'SABOTAGED', 'ISOLATED'].map((status) => {
            const isActive = statusFilter === status;
            const variant =
              status === 'SABOTAGED' || status === 'ALERT'
                ? 'btn-crimson'
                : status === 'NOMINAL'
                ? 'btn-forest'
                : 'btn-charcoal';
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`btn btn-sm ${variant} ${isActive ? 'is-active' : ''}`}
              >
                {status === 'ALL' ? 'All Buses' : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: '220px', flex: '0 1 280px' }}>
          <Search
            size={14}
            color="var(--charcoal-500)"
            style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter bus, node, or DER..."
            aria-label="Filter buses"
            className="editorial-input"
            style={{ paddingLeft: '2.2rem', minHeight: '36px' }}
          />
        </div>
      </div>

      {/* Matrix View */}
      {viewMode === 'matrix' ? (
        filteredBuses.length === 0 ? (
          <div
            style={{
              padding: '2.5rem',
              textAlign: 'center',
              border: '1px dashed var(--rule-strong)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--charcoal-500)',
              fontSize: '0.875rem',
            }}
          >
            No buses match the current filter criteria.
          </div>
        ) : (
          <div className="grid-bus-matrix">
            {filteredBuses.map((bus) => {
              const isSelected = selectedNode === bus.node_id;
              const isCompromised = bus.status === 'SABOTAGED' || bus.status === 'ALERT';
              const isIsolated = bus.status === 'ISOLATED';

              let borderColor = 'var(--rule-hairline)';
              let bgColor = 'var(--paper-base)';
              if (isSelected) {
                borderColor = 'var(--charcoal-950)';
                bgColor = 'var(--paper-card)';
              } else if (isCompromised) {
                borderColor = 'var(--crimson)';
                bgColor = 'var(--crimson-tint)';
              } else if (isIsolated) {
                borderColor = 'var(--charcoal-700)';
                bgColor = 'var(--paper-muted)';
              }

              return (
                <div
                  key={bus.bus_id}
                  onClick={() => onSelectNode(bus.node_id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectNode(bus.node_id);
                    }
                  }}
                  style={{
                    padding: '1.1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${borderColor}`,
                    backgroundColor: bgColor,
                    boxShadow: isSelected ? 'var(--shadow-elevated)' : 'none',
                    cursor: 'pointer',
                    transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        {getDeviceIcon(bus.type)}
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--charcoal-950)' }}>
                          {bus.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums" style={{ fontSize: '0.7rem', color: 'var(--charcoal-500)' }}>
                        {bus.vn_kv}kV
                      </span>
                    </div>

                    <div style={{ marginBottom: '0.7rem' }}>{getStatusBadge(bus.status)}</div>

                    {bus.latest ? (
                      <div className="font-mono tabular-nums" style={{ fontSize: '0.74rem', color: 'var(--charcoal-700)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--charcoal-500)' }}>Voltage</span>
                          <span
                            style={{
                              fontWeight: 700,
                              color:
                                bus.latest.voltage_pu < 0.95 || bus.latest.voltage_pu > 1.05
                                  ? 'var(--crimson)'
                                  : 'var(--charcoal-950)',
                            }}
                          >
                            {bus.latest.voltage_pu.toFixed(3)} pu
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--charcoal-500)' }}>Freq</span>
                          <span>{bus.latest.frequency_hz.toFixed(2)} Hz</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--charcoal-500)' }}>Power</span>
                          <span>{bus.latest.active_power_kw.toFixed(0)} kW</span>
                        </div>
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.75rem', color: 'var(--charcoal-400)', fontStyle: 'italic' }}>
                        Awaiting frame
                      </p>
                    )}
                  </div>

                  {isSelected && userRole !== 'auditor' && (
                    <div style={{ paddingTop: '0.65rem', borderTop: '1px solid var(--rule-hairline)' }}>
                      {isIsolated ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReconnectNode(bus.node_id);
                          }}
                          className="btn btn-sm btn-forest"
                          style={{ width: '100%' }}
                        >
                          Reconnect
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onIsolateNode(bus.node_id);
                          }}
                          className="btn btn-sm btn-crimson"
                          style={{ width: '100%' }}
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
        )
      ) : (
        /* Interactive SVG Schematic Topology View */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '1.5rem',
            alignItems: 'start',
          }}
        >
          <div className="charcoal-panel" style={{ padding: '1.25rem', overflowX: 'auto' }}>
            <svg
              viewBox="0 0 530 340"
              role="img"
              aria-label="Interactive IEEE 14-Bus schematic diagram"
              style={{ width: '100%', minWidth: '420px', height: 'auto', display: 'block' }}
            >
              {SCHEMATIC_EDGES.map(([a, b], idx) => {
                const p1 = BUS_COORDS[a];
                const p2 = BUS_COORDS[b];
                return (
                  <line
                    key={idx}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#3A403C"
                    strokeWidth="1.5"
                  />
                );
              })}

              {buses.map((bus, idx) => {
                const pt = BUS_COORDS[idx] || { x: 40 + idx * 32, y: 160 };
                const isSelected = selectedNode === bus.node_id;
                const isCompromised = bus.status === 'SABOTAGED' || bus.status === 'ALERT';
                const isIsolated = bus.status === 'ISOLATED';

                const stroke = isCompromised
                  ? '#F87171'
                  : isIsolated
                  ? '#767E79'
                  : '#4ADE80';

                return (
                  <g
                    key={bus.bus_id}
                    onClick={() => onSelectNode(bus.node_id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="22"
                        fill="none"
                        stroke="#F6F5F1"
                        strokeWidth="1.2"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="16"
                      fill={isSelected ? '#262B28' : '#121413'}
                      stroke={stroke}
                      strokeWidth={isSelected ? '2' : '1.4'}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3}
                      textAnchor="middle"
                      fill={stroke}
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      B{bus.bus_id + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selectedBusObj && (
            <div
              style={{
                backgroundColor: 'var(--paper-base)',
                border: '1px solid var(--rule-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '1.4rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.1rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="section-kicker">Selected Bus Inspector</span>
                  <h3 className="font-display" style={{ fontSize: '1.3rem' }}>
                    {selectedBusObj.name} ({selectedBusObj.node_id})
                  </h3>
                </div>
                {getStatusBadge(selectedBusObj.status)}
              </div>

              <div className="font-mono tabular-nums" style={{ fontSize: '0.8rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--paper-card)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-xs)' }}>
                  <span style={{ color: 'var(--charcoal-500)', display: 'block', fontSize: '0.6875rem', marginBottom: '0.2rem' }}>DER Type</span>
                  <strong>{selectedBusObj.type}</strong>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--paper-card)', border: '1px solid var(--rule-hairline)', borderRadius: 'var(--radius-xs)' }}>
                  <span style={{ color: 'var(--charcoal-500)', display: 'block', fontSize: '0.6875rem', marginBottom: '0.2rem' }}>Nominal kV</span>
                  <strong>{selectedBusObj.vn_kv} kV</strong>
                </div>
              </div>

              {userRole !== 'auditor' && (
                <div>
                  {selectedBusObj.status === 'ISOLATED' ? (
                    <button
                      type="button"
                      onClick={() => onReconnectNode(selectedBusObj.node_id)}
                      className="btn btn-forest"
                      style={{ width: '100%' }}
                    >
                      Reconnect Inverter Feeder
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onIsolateNode(selectedBusObj.node_id)}
                      className="btn btn-crimson"
                      style={{ width: '100%' }}
                    >
                      Isolate Feeder Now
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
