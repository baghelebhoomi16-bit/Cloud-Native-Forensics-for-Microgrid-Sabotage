# Technical Implementation Architecture & Specifications

## 1. System Design & Architectural Decisions

### 1.1 Microgrid Simulation Layer
- Built with `pandapower` (Python), standardizing on the IEEE 14-bus test feeder.
- Integrated renewable resources:
  - Distributed Solar PV inverters on buses 2, 3, 6, and 8.
  - Battery Energy Storage System (BESS) on bus 4.
  - Utility Grid Intertie Slack bus on bus 1 ($V_0 = 1.06\text{ p.u.}$).
- Measurement Noise: Contaminated with realistic Gaussian white noise ($\sigma_V = 0.6\%$, $\sigma_f = 0.02\text{ Hz}$, $\sigma_P = 1.2\%$) reflecting industrial PMUs and smart meters.

### 1.2 Snapshotless State Capture
- Eliminates traditional VM/disk snapshot freezing by capturing per-event execution metadata:
  - Function duration (`duration_ms` via `time.perf_counter()`)
  - Memory consumption (`memory_mb` via process RSS)
  - Caller identification (`caller_id` via header authentication)
  - Cryptographic input digest (`input_hash_sha256`)
- Invariant binding: The telemetry record and execution metadata are serialized into deterministic canonical JSON (sorted keys, no whitespace) and hashed to produce an immutable 64-character SHA-256 record hash.

### 1.3 Attribution Engine & Anomaly Risk Score
- **Rule Engine**: Deterministic fast-path checks enforcing:
  - ANSI C84.1 voltage bands: Range A ($0.95 - 1.05\text{ p.u.}$), Range B ($0.90 - 1.06\text{ p.u.}$), Out-of-band ($<0.90$ or $>1.06\text{ p.u.}$).
  - IEEE 1547 frequency trip limits: Under-frequency ($<59.50\text{ Hz}$), Over-frequency ($>60.50\text{ Hz}$).
  - RoCoF limit: $|df/dt| > 0.50\text{ Hz/s}$.
  - Power conservation: $|S - \sqrt{P^2 + Q^2}|$.
- **Isolation Forest Classifier**:
  - Implemented in pure NumPy (Liu, Ting, Zhou 2008) to avoid external C-extension binary dependencies on Windows Application Control (WDAC).
  - Produces an empirical Anomaly Risk Score (0–100) mapped from path lengths:
    $$s(x, \psi) = 2^{-\frac{E(h(x))}{c(\psi)}}$$
  - *Documented Caveat*: Explicitly marked as an empirical isolation depth heuristic, not a calibrated Bayesian posterior probability.
- **Decision Policy**:
  - Score $>85$ OR Rule `CRITICAL` $\implies$ `AUTO_ISOLATE`
  - Score $40 - 85$ OR Rule `WARNING` $\implies$ `HUMAN_REVIEW`
  - Score $<40$ AND Rule `NOMINAL` $\implies$ `LOG_ONLY`

### 1.4 Cryptographic Preservation & Independent Verification
- Binary SHA-256 Merkle tree with canonical JSON leaf serialization.
- Generates $O(\log N)$ inclusion proofs: `[(sibling_hash, direction)]`.
- Stored in a Write-Once-Read-Many (WORM) evidence vault with digital header seals simulating AWS S3 Object Lock in Compliance Mode.
- Independent offline CLI tool (`forensics/verify_cli.py`) enables third-party verification without connecting to databases or APIs.

---

## 2. End-to-End Verification Summary

The test suite validates:
1. `tests/test_simulation.py`: Power flow convergence, telemetry generation, and attack injection.
2. `tests/test_ingestion.py`: Schema validation, snapshotless execution metadata tagging, and WORM evidence store immutability.
3. `tests/test_attribution.py`: Physical rule violations, Isolation Forest risk score calculation, and policy decisions.
4. `tests/test_forensics.py`: SHA-256 Merkle tree calculation, audit proofs, and deliberate bit-level tampering detection.
5. `tests/test_auth.py`: JWT token generation, password hashing, and RBAC role checks.
6. `tests/test_dashboard.py`: Dashboard API, attack injection, and in-dashboard cryptographic verification.
