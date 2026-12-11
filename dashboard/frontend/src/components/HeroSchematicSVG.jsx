import React from 'react';

/**
 * Custom editorial SVG schematic illustrating the 3-stage pipeline:
 * IEEE 14-Bus DER Telemetry -> Snapshotless Attribution -> WORM Merkle Seal.
 */
export default function HeroSchematicSVG({ activeNodes = 14, alertCount = 0, bundleCount = 0 }) {
  const hasAlert = alertCount > 0;

  return (
    <svg
      viewBox="0 0 560 340"
      role="img"
      aria-label="AEGISGRID IEEE 14-Bus telemetry forensics and Merkle chain schematic"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {/* Subtle Architectural Grid Background */}
      <defs>
        <pattern id="editorialGrid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path
            d="M 28 0 L 0 0 0 28"
            fill="none"
            stroke="rgba(246, 245, 241, 0.07)"
            strokeWidth="1"
          />
        </pattern>
      </defs>

      <rect width="560" height="340" rx="10" fill="#121413" />
      <rect width="560" height="340" rx="10" fill="url(#editorialGrid)" />

      {/* Frame Border */}
      <rect
        x="1"
        y="1"
        width="558"
        height="338"
        rx="9"
        fill="none"
        stroke="#262B28"
        strokeWidth="1.5"
      />

      {/* Top Schematic Header */}
      <text
        x="24"
        y="30"
        fill="#767E79"
        fontSize="10"
        fontFamily="var(--font-mono)"
        letterSpacing="1.5"
      >
        SCHEMATIC 01 // SNAPSHOTLESS CUSTODY ARCHITECTURE
      </text>
      <circle cx="526" cy="26" r="4" fill={hasAlert ? '#F87171' : '#4ADE80'} />

      {/* Stage 1: IEEE 14-Bus Microgrid Ring */}
      <g transform="translate(24, 58)">
        <rect
          x="0"
          y="0"
          width="156"
          height="218"
          rx="8"
          fill="#1A1D1B"
          stroke="#3A403C"
          strokeWidth="1.2"
        />
        <text x="14" y="24" fill="#F6F5F1" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
          01. DER Telemetry
        </text>
        <text x="14" y="40" fill="#767E79" fontSize="9.5" fontFamily="var(--font-mono)">
          {activeNodes} IEEE Buses · 60 Hz
        </text>

        {/* Bus Ring Topology */}
        <circle
          cx="78"
          cy="122"
          r="46"
          fill="none"
          stroke="#3A403C"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <line x1="78" y1="76" x2="78" y2="168" stroke="#262B28" strokeWidth="1.2" />
        <line x1="32" y1="122" x2="124" y2="122" stroke="#262B28" strokeWidth="1.2" />

        {/* Bus Nodes */}
        {[
          { cx: 78, cy: 76, label: 'B1', color: '#4ADE80' },
          { cx: 118, cy: 99, label: 'PV2', color: '#4ADE80' },
          { cx: 118, cy: 145, label: 'PV3', color: hasAlert ? '#F87171' : '#4ADE80' },
          { cx: 78, cy: 168, label: 'BESS', color: '#4ADE80' },
          { cx: 38, cy: 145, label: 'B6', color: '#4ADE80' },
          { cx: 38, cy: 99, label: 'B8', color: '#4ADE80' },
        ].map((n, idx) => (
          <g key={idx}>
            <circle cx={n.cx} cy={n.cy} r="11" fill="#121413" stroke={n.color} strokeWidth="1.5" />
            <text
              x={n.cx}
              y={n.cy + 3.5}
              textAnchor="middle"
              fill={n.color}
              fontSize="7.5"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {n.label}
            </text>
          </g>
        ))}

        <text x="14" y="200" fill="#4ADE80" fontSize="9" fontFamily="var(--font-mono)">
          ANSI C84.1 / IEEE 1547
        </text>
      </g>

      {/* Connector 1 -> 2 */}
      <line
        x1="180"
        y1="167"
        x2="204"
        y2="167"
        stroke="#4ADE80"
        strokeWidth="1.5"
        className="svg-flow-line"
      />
      <polygon points="204,163 211,167 204,171" fill="#4ADE80" />

      {/* Stage 2: Dual-Path Attribution */}
      <g transform="translate(212, 58)">
        <rect
          x="0"
          y="0"
          width="156"
          height="218"
          rx="8"
          fill="#1A1D1B"
          stroke={hasAlert ? '#B91C1C' : '#3A403C'}
          strokeWidth="1.2"
        />
        <text x="14" y="24" fill="#F6F5F1" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
          02. Attribution
        </text>
        <text x="14" y="40" fill="#767E79" fontSize="9.5" fontFamily="var(--font-mono)">
          Rule Primary + ML
        </text>

        {/* Rule Engine Box */}
        <rect x="14" y="58" width="128" height="54" rx="5" fill="#121413" stroke="#166534" strokeWidth="1.2" />
        <text x="24" y="77" fill="#4ADE80" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
          Physics Rule Engine
        </text>
        <text x="24" y="94" fill="#A3ACA6" fontSize="8.5" fontFamily="var(--font-mono)">
          Deterministic Breaker Trip
        </text>

        {/* Isolation Forest Box */}
        <rect x="14" y="124" width="128" height="54" rx="5" fill="#121413" stroke="#B91C1C" strokeWidth="1.2" />
        <text x="24" y="143" fill="#F87171" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
          Isolation Forest ML
        </text>
        <text x="24" y="160" fill="#A3ACA6" fontSize="8.5" fontFamily="var(--font-mono)">
          Advisory Risk (0–100)
        </text>

        <text
          x="14"
          y="200"
          fill={hasAlert ? '#F87171' : '#A3ACA6'}
          fontSize="9"
          fontFamily="var(--font-mono)"
        >
          {alertCount} Active Incidents
        </text>
      </g>

      {/* Connector 2 -> 3 */}
      <line
        x1="368"
        y1="167"
        x2="392"
        y2="167"
        stroke={hasAlert ? '#F87171' : '#4ADE80'}
        strokeWidth="1.5"
        className="svg-flow-line"
      />
      <polygon points="392,163 399,167 392,171" fill={hasAlert ? '#F87171' : '#4ADE80'} />

      {/* Stage 3: Merkle Evidence Seal */}
      <g transform="translate(400, 58)">
        <rect
          x="0"
          y="0"
          width="136"
          height="218"
          rx="8"
          fill="#1A1D1B"
          stroke="#3A403C"
          strokeWidth="1.2"
        />
        <text x="14" y="24" fill="#F6F5F1" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
          03. Merkle Seal
        </text>
        <text x="14" y="40" fill="#767E79" fontSize="9.5" fontFamily="var(--font-mono)">
          SHA-256 WORM Vault
        </text>

        {/* Merkle Tree Diagram */}
        <circle cx="68" cy="76" r="12" fill="#121413" stroke="#4ADE80" strokeWidth="1.5" />
        <text x="68" y="79" textAnchor="middle" fill="#4ADE80" fontSize="7.5" fontFamily="var(--font-mono)">
          ROOT
        </text>

        <line x1="60" y1="86" x2="42" y2="112" stroke="#3A403C" strokeWidth="1.2" />
        <line x1="76" y1="86" x2="94" y2="112" stroke="#3A403C" strokeWidth="1.2" />

        <rect x="28" y="112" width="28" height="18" rx="3" fill="#121413" stroke="#5B635E" />
        <text x="42" y="124" textAnchor="middle" fill="#F6F5F1" fontSize="7" fontFamily="var(--font-mono)">
          H01
        </text>

        <rect x="80" y="112" width="28" height="18" rx="3" fill="#121413" stroke="#5B635E" />
        <text x="94" y="124" textAnchor="middle" fill="#F6F5F1" fontSize="7" fontFamily="var(--font-mono)">
          H23
        </text>

        <line x1="36" y1="130" x2="26" y2="152" stroke="#3A403C" strokeWidth="1" />
        <line x1="48" y1="130" x2="54" y2="152" stroke="#3A403C" strokeWidth="1" />
        <line x1="88" y1="130" x2="82" y2="152" stroke="#3A403C" strokeWidth="1" />
        <line x1="100" y1="130" x2="110" y2="152" stroke="#3A403C" strokeWidth="1" />

        {[20, 48, 76, 104].map((x, idx) => (
          <rect
            key={idx}
            x={x}
            y="152"
            width="14"
            height="14"
            rx="2"
            fill="#121413"
            stroke={idx === 2 ? '#F87171' : '#5B635E'}
            strokeWidth="1.2"
          />
        ))}

        <text x="14" y="200" fill="#4ADE80" fontSize="9" fontFamily="var(--font-mono)">
          {bundleCount} Bundles Sealed
        </text>
      </g>

      {/* Bottom Caption Bar */}
      <line x1="24" y1="298" x2="536" y2="298" stroke="#262B28" strokeWidth="1" />
      <text x="24" y="318" fill="#767E79" fontSize="9.5" fontFamily="var(--font-mono)">
        CUSTODY: ZERO-SNAPSHOT EXECUTION METADATA · BIT-LEVEL AUDITABILITY
      </text>
    </svg>
  );
}
