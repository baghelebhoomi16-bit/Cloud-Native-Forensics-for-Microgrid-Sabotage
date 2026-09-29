# Dashboard Backend Implementation Details

## Endpoints Specification
- `POST /api/v1/auth/login`: Authenticates demo users (`operator`, `auditor`, `admin`) and returns JWT.
- `GET /api/v1/dashboard/topology`: Returns bus nodes (1–14) and transmission branches with live status colors:
  - `NOMINAL` (Normal operating state)
  - `ALERT` (Active incident flagged)
  - `SABOTAGED` (FDIA injection ongoing)
  - `ISOLATED` (Electrically disconnected from feeder)
- `GET /api/v1/dashboard/alerts`: Active alert list with:
  - Physical rule violations
  - Empirical **"Anomaly Risk Score" (0–100)**
  - Decision policy recommendation (`AUTO_ISOLATE`, `HUMAN_REVIEW`, `LOG_ONLY`)
  - Evidence bundle identifier
- `POST /api/v1/dashboard/evidence/verify`: Executes independent cryptographic verification of SHA-256 Merkle root and leaf proofs.
- `POST /api/v1/simulation/inject`: Injects attack scenarios on-demand.
