# Test Suite

## Overview
Automated test suite verifying the microgrid forensic prototype across all components:
- `test_simulation.py`: Grid model, DERs, power flow convergence, telemetry generator, and FDIA injector.
- `test_ingestion.py`: Ingestion API, snapshotless execution metadata capture, rolling buffer, and WORM evidence store immutability.
- `test_attribution.py`: Physical rule violations (ANSI C84.1, IEEE 1547, RoCoF), Isolation Forest model scoring, and decision policies.
- `test_forensics.py`: Merkle tree binary construction, inclusion proofs, evidence bundle sealing, and bit-level tampering detection.
- `test_auth.py`: JWT token generation, password hashing, and RBAC role checks.
- `test_dashboard.py`: Dashboard operations API, simulation step, attack injection, and in-dashboard cryptographic verification.

## Running Tests
```powershell
.venv\Scripts\python.exe -m pytest tests/ -v
```
