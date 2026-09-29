# Storage Layer Implementation Details

## Dual-Tier Persistence Architecture

### 1. Snapshotless Rolling Buffer
- Fast triage during sabotage investigation requires immediate access to the preceding 50–100 telemetry events leading up to the anomaly.
- Rather than triggering heavy VM/disk snapshots, `TelemetryStore` maintains an in-memory ring buffer:
  $$B_{\text{node}} = [e_{t-99}, e_{t-98}, \dots, e_t]$$
- When an alert fires, this in-memory window is sliced in $<1\text{ ms}$ and passed directly to the Merkle Evidence Sealer.

### 2. WORM Evidence Vault & S3 Object Lock Semantics
- In legal and regulatory proceedings (NERC CIP, IEEE 1547.3), forensic digital evidence must survive scrutiny.
- `EvidenceStore` enforces:
  - If a file `bundle_<id>.json` exists, any secondary write raises `ImmutabilityViolationError`.
  - Read-only file permission bits are locked (`0o444`).
  - Evidence manifest (`evidence_manifest.json`) indexes each bundle by its immutable SHA-256 hash and Merkle root.
