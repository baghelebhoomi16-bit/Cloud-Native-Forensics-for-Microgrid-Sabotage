# Forensic Evidence Preservation Layer

## Overview
This module preserves microgrid incident windows in a cryptographically tamper-evident chain using a binary SHA-256 Merkle tree and hash map index. 

## Key Capabilities
1. **Deterministic Canonical Leaf Hashing**:
   - Telemetry events and snapshotless execution metadata are converted to canonical sorted JSON bytes before hashing to guarantee bit-level determinism across platforms.
2. **Cryptographic Inclusion Proofs (Audit Paths)**:
   - For every flagged sabotage event, the Merkle tree generates an $O(\log N)$ inclusion proof:
     $$\text{proof} = [(\text{sibling}_0, \text{direction}_0), \dots, (\text{sibling}_k, \text{direction}_k)]$$
3. **Immutable Evidence Bundles**:
   - Stored in a Write-Once-Read-Many (WORM) evidence vault with digital header seals.
4. **Independent Verification Tool (`verify_cli.py`)**:
   - Third-party auditors, regulators, or courts can verify bundle integrity completely offline:
     ```bash
     python -m forensics.verify_cli --bundle data/evidence_vault/bundle_xxx.json
     ```
