# Dashboard Backend Operations API

## Overview
This FastAPI backend exposes the complete microgrid SOC interface:
- Real-time IEEE 14-bus microgrid topology and live telemetry.
- Attack injection controls (sub-threshold ramp, scaling, constant bias, ephemeral pulse, out-of-band).
- Incident triage and one-click node isolation remediation.
- Immutable evidence vault explorer and in-browser cryptographic verification.

## Running the API Server
```powershell
.venv\Scripts\python.exe -m uvicorn dashboard.backend.dashboard_api:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation is available at `http://localhost:8000/docs`.
