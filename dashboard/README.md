# SOC Dashboard Module

## Overview
The SOC Dashboard provides a unified operations console for microgrid cybersecurity operators and forensic auditors.

## Submodules
- `backend/`: FastAPI operations backend (`dashboard_api.py`) exposing topology, live telemetry, alert triage, attack simulation, and cryptographic verification endpoints.
- `frontend/`: React 18 + Vite dashboard (`src/components/`, `src/pages/`) with dark glassmorphism styling, live telemetry waveforms, interactive Merkle visualizer, and one-click evidence verification.
