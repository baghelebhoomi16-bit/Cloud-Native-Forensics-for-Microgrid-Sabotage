# Test Suite Implementation Details

## Test Coverage Strategy
1. **Physical Soundness**:
   - Power flow convergence under solar irradiance shifts ($5\%$ to $100\%$) and load perturbations ($\pm 5\%$).
   - Physical constraints: voltage bounds $0.8 < V < 1.2\text{ p.u.}$, frequency nominal $60.0\text{ Hz}$.
2. **Snapshotless State Capture**:
   - Asserts non-null execution duration, memory footprint, and deterministic 64-character SHA-256 input hash per packet.
3. **Forensic Integrity & Tampering Resistance**:
   - Deliberate mutation test: Aligns raw telemetry data, alters a single float value, and validates that independent verification fails and pinpoints the exact tampered leaf index.
4. **WORM Storage Security**:
   - Verifies that attempting to write an evidence bundle with an existing ID throws `ImmutabilityViolationError`.
