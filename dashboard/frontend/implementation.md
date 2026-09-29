# Frontend Implementation Details

## Component Hierarchy
- `App.jsx`: Global state, sync interval, role context.
  - `Navbar.jsx`: Brand, role selection, auto-simulation toggle.
  - `DashboardPage.jsx`:
    - `MicrogridTopology.jsx`: 14-bus grid layout with live status indicators.
    - `TelemetryCharts.jsx`: Real-time mini SVG waveform visualizer with tolerance bands.
    - `AlertFeed.jsx`: Live incident feed with Anomaly Risk Score badges and triage.
  - `ForensicsPage.jsx`:
    - `EvidenceBundleViewer.jsx`: Bundle catalog with one-click independent integrity verification.
    - `MerkleVisualizer.jsx`: Interactive visual Merkle tree with audit path walkthroughs.
  - `SimulationPage.jsx`:
    - `AttackSimulatorPanel.jsx`: Defensible FDIA attack injection studio.
